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
  RECRUITMENT_STAGES,
  computeOwnerFinancialSummary,
  computeSalaryRangeBuckets,
  estimateMonthlyPayrollLine,
  getNextRecruitmentStage,
} from "../src/lib/admin-constants";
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
      summary.payrollReceivedCents -
        (summary.payrollPaidCents + summary.payrollPendingToCandidateCents),
      4_000_000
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
});
