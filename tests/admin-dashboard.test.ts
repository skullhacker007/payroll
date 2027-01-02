import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatCurrency } from "../src/lib/utils";
import {
  createAssetSchema,
  createCandidateSchema,
  createClientSchema,
  createEmployeeSchema,
  createFinanceEntrySchema,
  createInvestmentSchema,
  createLeaveRequestSchema,
  updateApprovalSchema,
  uuidParamSchema,
} from "../src/lib/validators/admin";
import {
  EMPLOYEE_DEPARTMENT_OPTIONS,
  EMPLOYEE_ROLE_OPTIONS,
  MONEY_SOURCES,
  RECEIVED_TYPES,
  RECRUITMENT_STAGES,
  ROLE_TO_DEPARTMENT,
  buildPaidRows,
  buildReceivedRows,
  computeCapitalRollover,
  computeOwnerFinancialSummary,
  computeSalaryRangeBuckets,
  estimateMonthlyPayrollLine,
  formatDateFilterLabel,
  getDateFilterPreset,
  getDepartmentForRole,
  getNextRecruitmentStage,
  getNormalizedCustomRange,
  inferMoneySource,
  inferReceivedType,
  matchesDateFilter,
} from "../src/lib/admin-constants";
import { DUMMY_ADMIN_DASHBOARD } from "../src/lib/dumydata";
import { EMPLOYEE_PROFILE } from "../src/server/services/employee-lifecycle";
import { FEATURED_EMPLOYEE } from "../src/server/services/mock-data";
import { buildDepartmentSummaries } from "../src/server/services/admin-dashboard";
import type { WorkerSummary } from "../src/types/domain";

describe("admin-dashboard helpers", () => {
  it("groups and sorts department summaries by monthly employee compensation", () => {
    const sampleEmployees: WorkerSummary[] = [
      {
        id: "h1",
        name: "Employee A",
        role: "Analyst",
        department: "Ops",
        type: "human",
        status: "active",
        compensationCents: 100_000,
        usageCostCents: 0,
        currency: "INR",
        autonomyLevel: "autonomous",
        lastRunAt: "2027-01-01T00:00:00Z",
      },
      {
        id: "h2",
        name: "Employee B",
        role: "Lead",
        department: "Engineering",
        type: "human",
        status: "active",
        compensationCents: 200_000,
        usageCostCents: 0,
        currency: "INR",
        autonomyLevel: "autonomous",
        lastRunAt: "2027-01-01T00:00:00Z",
      },
      {
        id: "h3",
        name: "Employee C",
        role: "Coordinator",
        department: "Ops",
        type: "human",
        status: "active",
        compensationCents: 80_000,
        usageCostCents: 0,
        currency: "INR",
        autonomyLevel: "autonomous",
        lastRunAt: "2027-01-01T00:00:00Z",
      },
    ];

    const result = buildDepartmentSummaries(sampleEmployees);
    assert.equal(result.length, 2);
    assert.equal(result[0].department, "Engineering");
    assert.equal(result[0].monthlyCostCents, 200_000);
    assert.equal(result[0].headcount, 1);

    assert.equal(result[1].department, "Ops");
    assert.equal(result[1].monthlyCostCents, 180_000);
    assert.equal(result[1].headcount, 2);
  });

  it("advances recruitment stages cleanly and returns null at terminal stage", () => {
    for (let i = 0; i < RECRUITMENT_STAGES.length - 1; i += 1) {
      assert.equal(
        getNextRecruitmentStage(RECRUITMENT_STAGES[i]),
        RECRUITMENT_STAGES[i + 1]
      );
    }
    assert.equal(getNextRecruitmentStage("hired"), null);
  });

  it("estimates monthly payroll lines cleanly by gross slab with no hardcoded names", () => {
    const low = estimateMonthlyPayrollLine(4_000_000); // ₹40,000
    assert.equal(low.taxRateBps, 0);
    assert.equal(low.tdsCents, 0);
    assert.equal(low.netCents, low.grossCents - low.statutoryCents);

    const mid = estimateMonthlyPayrollLine(12_000_000); // ₹1,20,000
    assert.equal(mid.taxRateBps, 1000);
    assert.equal(mid.tdsCents, 1_200_000);
    assert.equal(mid.netCents, mid.grossCents - mid.tdsCents - mid.statutoryCents);

    const high = estimateMonthlyPayrollLine(25_000_000); // ₹2,50,000
    assert.equal(high.taxRateBps, 2000);
    assert.equal(high.tdsCents, 5_000_000);

    const zero = estimateMonthlyPayrollLine(-500);
    assert.equal(zero.grossCents, 0);
    assert.equal(zero.netCents, 0);
  });

  it("defines received types and money sources and infers classifications accurately", () => {
    assert.deepEqual(RECEIVED_TYPES, [
      "Website",
      "Android",
      "iOS",
      "Digital Marketing",
      "Payroll",
      "Certification",
    ]);
    assert.deepEqual(MONEY_SOURCES, ["Phoenix", "Payrolls"]);

    assert.equal(
      inferReceivedType({ scope: "payroll", partyName: "Client A", description: null, clientId: null }),
      "Payroll"
    );
    assert.equal(
      inferReceivedType({ scope: "company", partyName: "Acme", description: "iOS app build", clientId: null }),
      "iOS"
    );
    assert.equal(
      inferReceivedType({ scope: "company", partyName: "Beta", description: "Android Play Store", clientId: null }),
      "Android"
    );
    assert.equal(
      inferReceivedType({ scope: "company", partyName: "Gamma", description: "Digital marketing SEO", clientId: null }),
      "Digital Marketing"
    );
    assert.equal(
      inferReceivedType({ scope: "company", partyName: "Delta", description: "AWS Certification", clientId: null }),
      "Certification"
    );
    assert.equal(
      inferReceivedType({ scope: "company", partyName: "Epsilon", description: "Portal redesign", clientId: null }),
      "Website"
    );

    assert.equal(inferMoneySource("payroll", "Payrolls"), "Payrolls");
    assert.equal(inferMoneySource("company", "Payroll"), "Payrolls");
    assert.equal(inferMoneySource("company", "Assets"), "Phoenix");
    assert.equal(inferMoneySource("company", "Salaries"), "Phoenix");
    assert.equal(inferMoneySource("company", "Maintenance"), "Phoenix");

    // "Advisory" must not trigger the "ad" Digital Marketing keyword
    assert.equal(
      inferReceivedType({
        scope: "company",
        partyName: "Advisory Invoice #104",
        description: "Due within 15 days",
        clientId: null,
      }),
      "Website"
    );
  });

  it("reconciles centralized dummy bank ledger across Dot Phoenix and Payroll Operations with no duplicates", () => {
    const { financeEntries, ownerSummary: s } = DUMMY_ADMIN_DASHBOARD;
    const received = buildReceivedRows(financeEntries);
    const paid = buildPaidRows(financeEntries);

    const aaRows = received.rows.filter((r) => r.name === "AA Infotech");
    assert.equal(aaRows.length, 1);
    assert.equal(aaRows[0].receivedCents, 15_000_000);
    assert.equal(aaRows[0].pendingCents, 9_000_000);

    assert.equal(
      received.totalReceivedCents,
      s.companyReceivedCents + s.payrollReceivedCents
    );
    assert.equal(
      received.totalPendingCents,
      s.companyPendingReceivableCents + s.payrollPendingFromClientCents
    );
    assert.equal(
      paid.totalPaidCents,
      s.companyPaidCents + s.payrollPaidCents
    );
    assert.equal(
      paid.totalPendingCents,
      s.companyHoldPayableCents + s.payrollPendingToCandidateCents
    );

    const phoenixBalance =
      s.capitalInvestmentCents + s.companyReceivedCents - s.companyPaidCents;
    const payrollBalance = s.payrollReceivedCents - s.payrollPaidCents;
    assert.equal(phoenixBalance, 5_000_000);
    assert.equal(payrollBalance, 8_500_000);
    assert.equal(s.payrollPaidCents, 26_500_000);
    assert.equal(s.payrollPendingToCandidateCents, 0);
    assert.equal(phoenixBalance + payrollBalance, s.currentAccountBalanceCents);
    assert.equal(s.currentAccountBalanceCents, 13_500_000);

    // Assets Registry purchase cost must match Outflow -> Assets ledger category
    const assetsOutflow = paid.rows.find((r) => r.category === "Assets")?.paidCents ?? 0;
    const assetsPurchaseSum = DUMMY_ADMIN_DASHBOARD.assets.reduce(
      (sum, a) => sum + a.purchaseValueCents,
      0
    );
    assert.equal(assetsPurchaseSum, assetsOutflow);
    assert.equal(s.assetPurchaseTotalCents, assetsOutflow);
    assert.equal(s.totalInvestmentCents, assetsOutflow);
    assert.equal(s.totalAssetsValueCents, assetsOutflow);
    assert.equal(
      s.totalAssetsValueCents,
      s.computersValueCents + s.movableAssetsValueCents + s.immovableAssetsValueCents
    );
    // Capital investments table total matches Overview Capital Amount
    const investmentsSum = DUMMY_ADMIN_DASHBOARD.investments.reduce(
      (sum, inv) => sum + inv.amountCents,
      0
    );
    assert.equal(investmentsSum, s.capitalInvestmentCents);

    // Demo user portal employee (Priya Nair) is synced into admin snapshot
    const priyaInAdmin = DUMMY_ADMIN_DASHBOARD.employees.find(
      (e) => e.id === FEATURED_EMPLOYEE.id
    );
    assert.ok(priyaInAdmin);
    assert.equal(priyaInAdmin.name, FEATURED_EMPLOYEE.name);
    assert.equal(priyaInAdmin.email, EMPLOYEE_PROFILE.email);
    assert.equal(priyaInAdmin.role, FEATURED_EMPLOYEE.role);
    assert.equal(priyaInAdmin.department, FEATURED_EMPLOYEE.department);
    assert.equal(priyaInAdmin.compensationCents, FEATURED_EMPLOYEE.compensationCents);
    assert.equal(DUMMY_ADMIN_DASHBOARD.summary.ledgerBalanced, true);
    assert.equal(
      DUMMY_ADMIN_DASHBOARD.summary.debitTotalCents,
      DUMMY_ADMIN_DASHBOARD.summary.creditTotalCents
    );
    assert.equal(
      DUMMY_ADMIN_DASHBOARD.employees.reduce((sum, e) => sum + e.compensationCents, 0),
      DUMMY_ADMIN_DASHBOARD.payrollRuns[0].grossTotalCents
    );
  });

  it("filters records accurately by month, year, Indian FY, and custom date range", () => {
    const base = { mode: "all" as const, month: "2027-01", year: "2027", fy: "2026-27", from: "", to: "" };
    assert.equal(matchesDateFilter("2027-01-05T00:00:00.000Z", base), true);
    assert.equal(matchesDateFilter("2027-01-05T00:00:00.000Z", { ...base, mode: "month" }), true);
    assert.equal(matchesDateFilter("2027-02-05T00:00:00.000Z", { ...base, mode: "month" }), false);
    assert.equal(matchesDateFilter("2027-11-01T00:00:00.000Z", { ...base, mode: "year" }), true);
    assert.equal(matchesDateFilter("2026-12-31T00:00:00.000Z", { ...base, mode: "year" }), false);
    assert.equal(matchesDateFilter("2026-04-01T00:00:00.000Z", { ...base, mode: "fy" }), true);
    assert.equal(matchesDateFilter("2027-03-31T00:00:00.000Z", { ...base, mode: "fy" }), true);
    assert.equal(matchesDateFilter("2027-04-01T00:00:00.000Z", { ...base, mode: "fy" }), false);
    assert.equal(
      matchesDateFilter("2027-01-05T00:00:00.000Z", { ...base, mode: "custom", from: "2027-01-03", to: "2027-01-06" }),
      true
    );
    assert.equal(
      matchesDateFilter("2027-01-07T00:00:00.000Z", { ...base, mode: "custom", from: "2027-01-03", to: "2027-01-06" }),
      false
    );
    assert.equal(matchesDateFilter("invalid-date", { ...base, mode: "month" }), false);
    // Reversed custom ranges should still match entries inside the normalized bounds
    assert.equal(
      matchesDateFilter("2027-01-05T00:00:00.000Z", {
        ...base,
        mode: "custom",
        from: "2027-01-10",
        to: "2027-01-01",
      }),
      true
    );
    assert.deepEqual(getNormalizedCustomRange("2027-01-10", "2027-01-01"), {
      from: "2027-01-01",
      to: "2027-01-10",
    });
  });

  it("computes presets, labels, and distinct filtered dummy totals accurately", () => {
    const now = new Date("2027-01-02T00:00:00.000Z");
    assert.equal(getDateFilterPreset("all", now).mode, "all");
    assert.deepEqual(
      {
        mode: getDateFilterPreset("this_month", now).mode,
        month: getDateFilterPreset("this_month", now).month,
      },
      { mode: "month", month: "2027-01" }
    );
    assert.equal(getDateFilterPreset("last_month", now).month, "2026-12");
    assert.equal(getDateFilterPreset("this_fy", now).fy, "2026-27");
    assert.equal(getDateFilterPreset("last_fy", now).fy, "2025-26");

    assert.equal(formatDateFilterLabel(getDateFilterPreset("all", now)), "All Time");
    assert.equal(formatDateFilterLabel(getDateFilterPreset("this_month", now)), "Jan 2027");
    assert.equal(
      formatDateFilterLabel(getDateFilterPreset("this_fy", now)),
      "FY 2026-27 (Apr 2026 – Mar 2027)"
    );
    assert.equal(
      formatDateFilterLabel({
        mode: "custom",
        month: "2027-01",
        year: "2027",
        fy: "2026-27",
        from: "2027-01-05",
        to: "2027-01-01",
      }),
      "1 Jan 2027 – 5 Jan 2027"
    );

    // Ensure distributed dummy data produces distinct results per period
    const jan2027 = DUMMY_ADMIN_DASHBOARD.financeEntries.filter((e) =>
      matchesDateFilter(e.entryDate, getDateFilterPreset("this_month", now))
    );
    const dec2026 = DUMMY_ADMIN_DASHBOARD.financeEntries.filter((e) =>
      matchesDateFilter(e.entryDate, getDateFilterPreset("last_month", now))
    );
    const fy2025 = DUMMY_ADMIN_DASHBOARD.financeEntries.filter((e) =>
      matchesDateFilter(e.entryDate, getDateFilterPreset("last_fy", now))
    );
    const fy2026 = DUMMY_ADMIN_DASHBOARD.financeEntries.filter((e) =>
      matchesDateFilter(e.entryDate, getDateFilterPreset("this_fy", now))
    );

    assert.ok(jan2027.length > 0 && jan2027.length < DUMMY_ADMIN_DASHBOARD.financeEntries.length);
    assert.ok(dec2026.length > 0);
    assert.ok(fy2025.length > 0);
    assert.equal(fy2025.length + fy2026.length, DUMMY_ADMIN_DASHBOARD.financeEntries.length);
  });

  it("computes capital rollover and final profit after allocating capital to next year", () => {
    const res = computeCapitalRollover({
      openingCapitalCents: 10_000_000, // ₹1,00,000
      assetInvestedCents: 5_000_000, // ₹50,000
      totalProfitCents: 23_300_000, // ₹2,33,000
      allocatedToNextYearCents: 5_000_000, // ₹50,000
      interestEarnedCents: 500_000, // ₹5,000
      additionalInvestmentCents: 1_000_000, // ₹10,000
    });
    assert.equal(res.remainingCapitalCents, 5_000_000);
    assert.equal(res.excessFundedCents, 0);
    assert.equal(res.allocatedToNextYearCents, 5_000_000);
    assert.equal(res.nextYearOpeningCapitalCents, 11_500_000);
    assert.equal(res.finalProfitCents, 18_300_000);

    // Remaining capital never goes negative when assets exceed opening capital
    const overspent = computeCapitalRollover({
      openingCapitalCents: 2_000_000,
      assetInvestedCents: 5_000_000,
      totalProfitCents: 10_000_000,
      allocatedToNextYearCents: 3_000_000,
    });
    assert.equal(overspent.remainingCapitalCents, 0);
    assert.equal(overspent.excessFundedCents, 3_000_000);
    assert.equal(overspent.nextYearOpeningCapitalCents, 3_000_000);

    // Clamps allocation to available profit and handles zero profit
    const zeroProfit = computeCapitalRollover({
      openingCapitalCents: 10_000_000,
      assetInvestedCents: 5_000_000,
      totalProfitCents: 0,
      allocatedToNextYearCents: 5_000_000,
    });
    assert.equal(zeroProfit.allocatedToNextYearCents, 0);
    assert.equal(zeroProfit.nextYearOpeningCapitalCents, 5_000_000);
    assert.equal(zeroProfit.finalProfitCents, 0);
  });
});

describe("admin CRUD Zod validators", () => {
  it("validates UUID route params strictly", () => {
    assert.equal(
      uuidParamSchema.safeParse("550e8400-e29b-41d4-a716-446655440000").success,
      true
    );
    assert.equal(uuidParamSchema.safeParse("not-a-uuid").success, false);
    assert.equal(uuidParamSchema.safeParse("1; DROP TABLE workers").success, false);
  });

  it("blocks mass-assignment extra fields via .strict()", () => {
    const res = createEmployeeSchema.safeParse({
      name: "Test User",
      email: "test@vetanam.in",
      role: "Engineer",
      department: "Engineering",
      compensationCents: 100_000,
      isAdmin: true,
    });
    assert.equal(res.success, false);
  });

  it("accepts deactive worker status in employee validator", () => {
    const res = createEmployeeSchema.safeParse({
      name: "Test User",
      email: "test@vetanam.in",
      role: "Engineer",
      department: "Engineering",
      compensationCents: 100_000,
      status: "deactive",
    });
    assert.equal(res.success, true);
  });

  it("accepts valid client, candidate, leave, and approval payloads", () => {
    assert.equal(
      createClientSchema.safeParse({
        name: "Acme India",
        industry: "SaaS",
        contactName: "Ravi Kumar",
        contactEmail: "ravi@acme.in",
        employeeCount: 40,
        monthlyRetainerCents: 5_000_000,
        nextCycleDate: "2027-01-31T00:00:00Z",
        status: "deactive",
      }).success,
      true
    );
    assert.equal(
      createCandidateSchema.safeParse({
        name: "Kiran Rao",
        roleTitle: "Engineer",
        department: "Engineering",
        experienceYears: 5,
        expectedCtcAnnualCents: 200_000_000,
      }).success,
      true
    );
    assert.equal(
      createLeaveRequestSchema.safeParse({
        workerName: "Priya Nair",
        department: "Engineering",
        leaveType: "Earned Leave",
        dateRange: "Feb 1 - Feb 3, 2027",
        days: 3,
        reason: "Personal trip",
      }).success,
      true
    );
    assert.equal(
      updateApprovalSchema.safeParse({ status: "approved" }).success,
      true
    );
    assert.equal(
      updateApprovalSchema.safeParse({ status: "bypassed" }).success,
      false
    );
  });

  it("computes salary range buckets accurately across all 5 bands", () => {
    const buckets = computeSalaryRangeBuckets([
      { compensationCents: 2_500_000 }, // ₹25,000 -> 0-25k
      { compensationCents: 5_000_000 }, // ₹50,000 -> 25k-50k
      { compensationCents: 10_000_000 }, // ₹1,00,000 -> 50k-1l
      { compensationCents: 15_000_000 }, // ₹1,50,000 -> 1l-1.5l
      { compensationCents: 15_000_001 }, // > ₹1.5L -> gt-1.5l
    ]);

    assert.equal(buckets.length, 5);
    assert.deepEqual(
      buckets.map((b) => [b.id, b.count, b.sharePct]),
      [
        ["0-25k", 1, 20],
        ["25k-50k", 1, 20],
        ["50k-1l", 1, 20],
        ["1l-1.5l", 1, 20],
        ["gt-1.5l", 1, 20],
      ]
    );
    assert.equal(buckets[4].totalMonthlyCents, 15_000_001);

    const empty = computeSalaryRangeBuckets([]);
    assert.ok(empty.every((b) => b.count === 0 && b.sharePct === 0));
  });

  it("computes owner financial summary for payroll, company, and assets", () => {
    const summary = computeOwnerFinancialSummary({
      employees: [
        { clientId: "c1", compensationCents: 5_000_000 },
        { clientId: null, compensationCents: 4_000_000 },
      ],
      clients: [{ id: "c1", status: "active", monthlyRetainerCents: 1_000_000 }],
      investments: [{ amountCents: 100_000_000 }, { amountCents: 50_000_000 }],
      assets: [
        { assetClass: "computer", purchaseValueCents: 8_000_000, currentValueCents: 6_500_000 },
        { assetClass: "movable", purchaseValueCents: 4_000_000, currentValueCents: 0 },
        { assetClass: "immovable", purchaseValueCents: 50_000_000, currentValueCents: 55_000_000 },
      ],
      financeEntries: [
        { scope: "payroll", entryType: "received", amountCents: 20_000_000, status: "settled" },
        { scope: "payroll", entryType: "paid", amountCents: 14_000_000, status: "settled" },
        { scope: "payroll", entryType: "pending_receivable", amountCents: 5_000_000, status: "open" },
        { scope: "payroll", entryType: "pending_receivable", amountCents: 99_000, status: "settled" },
        { scope: "payroll", entryType: "pending_payable", amountCents: 2_000_000, status: "open" },
        { scope: "company", entryType: "received", amountCents: 10_000_000, status: "settled" },
        { scope: "company", entryType: "paid", amountCents: 3_000_000, status: "settled" },
        { scope: "company", entryType: "pending_receivable", amountCents: 4_000_000, status: "open" },
        { scope: "company", entryType: "pending_payable", amountCents: 1_500_000, status: "open" },
      ],
    });

    assert.equal(summary.payrollReceivedCents, 20_000_000);
    assert.equal(summary.payrollPaidCents, 14_000_000);
    assert.equal(summary.payrollPendingFromClientCents, 5_000_000);
    assert.equal(summary.payrollPendingToCandidateCents, 2_000_000);
    assert.equal(summary.payrollRevenueCents, 25_000_000);
    assert.equal(summary.payrollNetMarginCents, 9_000_000);
    assert.equal(summary.payrollEmployeesCount, 1);
    assert.equal(summary.phoenixEmployeesCount, 1);
    assert.equal(summary.capitalInvestmentCents, 150_000_000);
    assert.equal(summary.assetPurchaseTotalCents, 62_000_000);
    assert.equal(summary.totalInvestmentCents, 62_000_000);
    // Synced with Overview top bar: capital + total received - total paid
    assert.equal(
      summary.currentAccountBalanceCents,
      summary.capitalInvestmentCents +
        summary.companyReceivedCents +
        summary.payrollReceivedCents -
        summary.companyPaidCents -
        summary.payrollPaidCents
    );
    assert.equal(summary.currentAccountBalanceCents, 163_000_000);
    // Synced with Dot Phoenix Solutions section formulas
    const phoenixTarget =
      summary.companyReceivedCents + summary.companyPendingReceivableCents;
    assert.equal(
      phoenixTarget - summary.companyReceivedCents,
      summary.companyPendingReceivableCents
    );
    assert.equal(
      summary.companyReceivedCents - summary.companyPaidCents,
      7_000_000
    );
    // Synced with Payroll Operations section formulas
    const payrollTarget =
      summary.payrollReceivedCents + summary.payrollPendingFromClientCents;
    assert.equal(
      payrollTarget - summary.payrollReceivedCents,
      summary.payrollPendingFromClientCents
    );
    assert.equal(
      summary.payrollReceivedCents - summary.payrollPaidCents,
      6_000_000
    );
    assert.equal(summary.companyRevenueCents, 39_000_000);
    assert.equal(summary.companyExpenditureCents, 4_500_000);
    assert.equal(summary.totalExpenditureCents, 20_500_000);
    assert.equal(summary.companyTotalProfitCents, 18_500_000);
    assert.equal(summary.computersValueCents, 6_500_000);
    assert.equal(summary.movableAssetsValueCents, 4_000_000);
    assert.equal(summary.immovableAssetsValueCents, 55_000_000);
    assert.equal(summary.totalAssetsValueCents, 65_500_000);
  });

  it("never outputs NaN in formatCurrency for invalid or missing numbers", () => {
    assert.equal(formatCurrency(Number.NaN), "₹0.00");
    assert.equal(formatCurrency(Number.POSITIVE_INFINITY), "₹0.00");
    assert.equal(formatCurrency(undefined as unknown as number), "₹0.00");
  });

  it("validates investment, asset, and finance entry schemas strictly", () => {
    assert.equal(
      createInvestmentSchema.safeParse({
        title: "Seed Capital",
        category: "equity",
        investorName: "Founder",
        amountCents: 50_000_000,
        investedDate: "2027-01-01",
      }).success,
      true
    );
    assert.equal(
      createInvestmentSchema.safeParse({
        title: "Bad",
        investorName: "Founder",
        amountCents: 100,
        investedDate: "2027-01-01",
        extraField: true,
      }).success,
      false
    );
    assert.equal(
      createAssetSchema.safeParse({
        name: "MacBook Pro",
        assetClass: "computer",
        category: "Laptop",
        purchaseDate: "2027-01-01",
        purchaseValueCents: 15_000_000,
      }).success,
      true
    );
    assert.equal(
      createFinanceEntrySchema.safeParse({
        scope: "company",
        entryType: "pending_payable",
        partyName: "Vendor A",
        amountCents: 2_500_000,
        entryDate: "2027-01-01",
      }).success,
      true
    );
  });

  it("maps each role 1:1 to a unique non-overlapping department", () => {
    const departments = EMPLOYEE_ROLE_OPTIONS.map((role) => ROLE_TO_DEPARTMENT[role]);
    assert.equal(new Set(departments).size, EMPLOYEE_ROLE_OPTIONS.length);
    assert.deepEqual(departments, EMPLOYEE_DEPARTMENT_OPTIONS);

    for (const role of EMPLOYEE_ROLE_OPTIONS) {
      assert.equal(getDepartmentForRole(role), ROLE_TO_DEPARTMENT[role]);
    }
    assert.equal(getDepartmentForRole(""), undefined);
    assert.equal(getDepartmentForRole("Unknown Role"), undefined);
  });
});
