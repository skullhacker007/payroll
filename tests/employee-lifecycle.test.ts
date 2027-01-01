import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateEpfBreakdown,
  calculateEsiApplicability,
  calculateFnfSettlement,
  calculateNewRegimeTaxFy2627,
  calculateTenure,
  computeForm16TaxBreakdown,
  DEFAULT_GMC_MONTHLY_EMPLOYER_PREMIUM_CENTS,
  DEFAULT_GMC_SUM_INSURED_CENTS,
  EMPLOYEE_ANNUAL_CTC,
  EMPLOYEE_EPF_LEDGER,
  EMPLOYEE_EPF_REMITTANCE_SUMMARY,
  EMPLOYEE_FNF_PREVIEW,
  EMPLOYEE_FORM_16,
  EMPLOYEE_HIKE_HISTORY,
  EMPLOYEE_INSURANCE_POLICIES,
  EMPLOYEE_NOMINEES,
  EMPLOYEE_PROFILE,
  EMPLOYEE_TOTAL_RECEIVED,
  getAvailableFinancialYears,
  getFinancialYearKeyFromPayslipId,
  getFinancialYearKeyFromPeriod,
  getForm16ForFinancialYear,
  getNomineeShareTotals,
  SHARED_EPF_LEDGER,
} from "../src/server/services/employee-lifecycle";
import { getEmployeePortalData } from "../src/server/services/employee-portal";
import {
  EMPLOYEE_PAYSLIPS,
  FEATURED_EMPLOYEE,
  LATEST_PAID_EMPLOYEE_PAYSLIP,
} from "../src/server/services/mock-data";

describe("Employee Lifecycle Synchronization & Calculations", () => {
  it("calculates exact tenure from joining date", () => {
    const t = calculateTenure("2023-07-10", "2027-01-01");
    assert.equal(t.years, 3);
    assert.equal(t.months, 5);
    assert.equal(t.display, "3 yrs 5 mos");

    const sameDay = calculateTenure("2027-01-01", "2027-01-01");
    assert.equal(sameDay.years, 0);
    assert.equal(sameDay.months, 0);
  });

  it("caps employer EPS at ₹15,000 wage ceiling and balances EPF to 12%", () => {
    const split = calculateEpfBreakdown(5_000_000); // ₹50,000 basic
    assert.equal(split.employeeEpfCents, 600_000); // ₹6,000
    assert.equal(split.employerEpsCents, 124_950); // 8.33% of ₹15,000
    assert.equal(split.employerEpfCents + split.employerEpsCents, 600_000);
    assert.equal(split.totalDepositCents, 1_200_000);

    // Synced with latest payslip
    assert.equal(
      EMPLOYEE_EPF_LEDGER[0].employeeEpfCents,
      EMPLOYEE_PAYSLIPS[0].epfCents
    );
    const expectedSharedTotal = SHARED_EPF_LEDGER.reduce(
      (sum, r) => sum + r.employeeEpfCents,
      0
    );
    assert.equal(
      EMPLOYEE_EPF_REMITTANCE_SUMMARY.employeeSharedEpfCents,
      expectedSharedTotal
    );
    assert.equal(
      EMPLOYEE_EPF_REMITTANCE_SUMMARY.sharedPayslipCount,
      SHARED_EPF_LEDGER.length
    );
    assert.ok(
      SHARED_EPF_LEDGER.every((r) => r.status === "credited"),
      "Only issued/shared payslips may appear in SHARED_EPF_LEDGER"
    );
  });

  it("applies ESI strictly up to the ₹21,000 monthly statutory ceiling", () => {
    const above = calculateEsiApplicability(12_500_000);
    assert.equal(above.applicable, false);
    assert.equal(above.employeeCents, 0);
    assert.equal(above.employerCents, 0);
    assert.equal(EMPLOYEE_PROFILE.esiApplicable, false);

    const within = calculateEsiApplicability(2_000_000); // ₹20,000
    assert.equal(within.applicable, true);
    assert.equal(within.employeeCents, 15_000); // 0.75%
    assert.equal(within.employerCents, 65_000); // 3.25%
  });

  it("keeps Form 16 FY 2026-27 reconciled with monthly payslip gross and TDS (incl. mid-year hike)", () => {
    // Apr–Aug 2026 (5 mos) @ ₹1,10,000 + Sep 2026–Mar 2027 (7 mos) @ ₹1,25,000 = ₹14,25,000
    const expectedAnnualGross = 5 * 11_000_000 + 7 * 12_500_000;
    const expectedAnnualTds = 5 * 390_000 + 7 * 715_000; // ₹69,550.00 (pre-hike ₹3,900/mo + post-hike ₹7,150/mo)
    const expectedYtdTds = 5 * 390_000 + 4 * 715_000; // ₹48,100.00 (Apr–Dec paid)

    assert.equal(EMPLOYEE_FORM_16.annualGrossCents, expectedAnnualGross);
    assert.equal(
      EMPLOYEE_FORM_16.taxableIncomeCents,
      expectedAnnualGross - EMPLOYEE_FORM_16.standardDeductionCents
    );
    assert.equal(EMPLOYEE_FORM_16.annualTaxProjectedCents, expectedAnnualTds);
    assert.equal(EMPLOYEE_FORM_16.tdsDeductedYtdCents, expectedYtdTds);
    assert.equal(
      EMPLOYEE_FORM_16.taxRemainingToDeductCents,
      expectedAnnualTds - expectedYtdTds
    );

    const quarterlyGrossSum = EMPLOYEE_FORM_16.quarters.reduce(
      (s, q) => s + q.grossPaidCents,
      0
    );
    const quarterlyTdsSum = EMPLOYEE_FORM_16.quarters.reduce(
      (s, q) => s + q.tdsDeductedCents,
      0
    );
    assert.equal(quarterlyGrossSum, expectedAnnualGross);
    assert.equal(quarterlyTdsSum, EMPLOYEE_FORM_16.annualTaxProjectedCents);
    assert.equal(
      EMPLOYEE_FORM_16.slabTaxCents + EMPLOYEE_FORM_16.cessCents,
      EMPLOYEE_FORM_16.annualTaxProjectedCents
    );
    assert.equal(
      EMPLOYEE_FORM_16.remainingMonthlyTdsCents,
      LATEST_PAID_EMPLOYEE_PAYSLIP.tdsCents
    );
  });

  it("starts any newly registered or OAuth user completely from scratch with zero dummy data", () => {
    const fresh = getEmployeePortalData({
      userId: "usr-user-999999",
      name: "New Hire",
      email: "newhire@company.in",
      department: "Engineering",
    });

    assert.equal(fresh.hasPayrollData, false);
    assert.equal(fresh.profile, null);
    assert.equal(fresh.latestPaidPayslip, null);
    assert.equal(fresh.annualCtc, null);
    assert.equal(fresh.epfSummary, null);
    assert.equal(fresh.form16, null);
    assert.equal(fresh.fnfPreview, null);
    assert.equal(fresh.payslips.length, 0);
    assert.equal(fresh.sharedEpfLedger.length, 0);
    assert.equal(fresh.insurancePolicies.length, 0);
    assert.equal(fresh.familyMembers.length, 0);
    assert.equal(fresh.nominees.length, 0);
    assert.equal(fresh.documents.length, 0);
    assert.equal(fresh.totalReceived, null);
    assert.equal(fresh.hikeHistory.length, 0);
    assert.equal(fresh.assets.length, 0);
    assert.equal(fresh.teamTree.length, 0);
    assert.equal(fresh.rewards.length, 0);
    assert.ok(fresh.onboardingChecklist.every((item) => item.status === "pending"));
  });

  it("tracks total received from shared payslips and matches current hike salary", () => {
    const paidSlips = EMPLOYEE_PAYSLIPS.filter((p) => p.status === "paid");
    assert.equal(EMPLOYEE_TOTAL_RECEIVED.paidCount, paidSlips.length);
    assert.equal(
      EMPLOYEE_TOTAL_RECEIVED.totalNetReceivedCents,
      paidSlips.reduce((sum, p) => sum + p.netCents, 0)
    );
    assert.equal(EMPLOYEE_PROFILE.dateOfJoining, "2025-09-01");
    assert.equal(
      EMPLOYEE_HIKE_HISTORY[EMPLOYEE_HIKE_HISTORY.length - 1].newMonthlyGrossCents,
      FEATURED_EMPLOYEE.compensationCents
    );
  });

  it("reconciles annual CTC from gross, employer EPF/EPS, gratuity provision, and insurance", () => {
    const insuranceAnnual = EMPLOYEE_INSURANCE_POLICIES.reduce(
      (s, p) => s + p.employerPremiumCents,
      0
    );
    assert.equal(
      EMPLOYEE_ANNUAL_CTC.insurancePremiumAnnualCents,
      insuranceAnnual
    );
    assert.equal(
      EMPLOYEE_ANNUAL_CTC.totalCtcCents,
      EMPLOYEE_ANNUAL_CTC.annualGrossCents +
        EMPLOYEE_ANNUAL_CTC.employerEpfAnnualCents +
        EMPLOYEE_ANNUAL_CTC.employerEpsAnnualCents +
        EMPLOYEE_ANNUAL_CTC.gratuityProvisionAnnualCents +
        EMPLOYEE_ANNUAL_CTC.insurancePremiumAnnualCents
    );
  });

  it("ensures every statutory nominee scheme totals exactly 100%", () => {
    const totals = getNomineeShareTotals(EMPLOYEE_NOMINEES);
    for (const [scheme, total] of totals.entries()) {
      assert.equal(total, 100, `Nominee shares for ${scheme} must total 100%`);
    }
  });

  it("calculates Full & Final Settlement synced with gratuity rule and notice shortfall", () => {
    const fnf = EMPLOYEE_FNF_PREVIEW;
    assert.equal(fnf.gratuityEligible, false);
    assert.equal(fnf.earnings.gratuityCents, 0);
    assert.equal(
      fnf.netPayableCents,
      fnf.earnings.totalEarningsCents - fnf.recoveries.totalRecoveriesCents
    );

    // Employee completing 5+ years with notice shortfall
    const fiveYearFnf = calculateFnfSettlement({
      monthlyGrossCents: 12_500_000,
      monthlyBasicCents: 5_000_000,
      earnedLeaveDays: 10,
      bonusCents: 0,
      monthlyEpfCents: 600_000,
      monthlyPtCents: 20_000,
      monthlyTdsCents: 1_125_000,
      noticeShortfallDays: 15,
      exitIsoDate: "2030-09-15",
    });
    assert.equal(fiveYearFnf.gratuityEligible, true);
    assert.ok(fiveYearFnf.earnings.gratuityCents > 0);
    assert.ok(fiveYearFnf.recoveries.noticeShortfallCents > 0);
  });

  it("computes FY 2026-27 New Regime tax accurately with Section 87A rebate and 4% cess", () => {
    // ₹12,75,000 gross -> ₹12,00,000 taxable -> full 87A rebate -> ₹0 total tax
    const rebateLimit = calculateNewRegimeTaxFy2627(127_500_000);
    assert.equal(rebateLimit.taxableIncomeCents, 120_000_000);
    assert.equal(rebateLimit.slabTaxCents, 6_000_000);
    assert.equal(rebateLimit.rebate87ACents, 6_000_000);
    assert.equal(rebateLimit.totalTaxCents, 0);

    // ₹13,20,000 gross -> ₹12,45,000 taxable -> Sec 87A marginal relief caps tax at ₹45,000 + ₹1,800 cess = ₹46,800
    const marginal = calculateNewRegimeTaxFy2627(132_000_000);
    assert.equal(marginal.taxableIncomeCents, 124_500_000);
    assert.equal(marginal.slabTaxCents, 6_675_000);
    assert.equal(marginal.marginalReliefCents, 2_175_000);
    assert.equal(marginal.cessCents, 180_000);
    assert.equal(marginal.totalTaxCents, 4_680_000);

    // ₹14,25,000 gross -> ₹13,50,000 taxable -> ₹82,500 slab + ₹3,300 cess = ₹85,800 (₹7,150/mo)
    const actualFy2627 = calculateNewRegimeTaxFy2627(142_500_000);
    assert.equal(actualFy2627.taxableIncomeCents, 135_000_000);
    assert.equal(actualFy2627.slabTaxCents, 8_250_000);
    assert.equal(actualFy2627.cessCents, 330_000);
    assert.equal(actualFy2627.totalTaxCents, 8_580_000);

    // ₹15,00,000 gross -> ₹14,25,000 taxable -> ₹93,750 slab + ₹3,750 cess = ₹97,500
    const fifteenLakh = calculateNewRegimeTaxFy2627(150_000_000);
    assert.equal(fifteenLakh.taxableIncomeCents, 142_500_000);
    assert.equal(fifteenLakh.slabTaxCents, 9_375_000);
    assert.equal(fifteenLakh.rebate87ACents, 0);
    assert.equal(fifteenLakh.cessCents, 375_000);
    assert.equal(fifteenLakh.totalTaxCents, 9_750_000);

    // ₹25,75,000 gross -> ₹25,00,000 taxable (hits top 30% bracket)
    const topBracket = calculateNewRegimeTaxFy2627(257_500_000);
    assert.equal(topBracket.taxableIncomeCents, 250_000_000);
    assert.equal(topBracket.slabTaxCents, 33_000_000);
    assert.equal(topBracket.totalTaxCents, 34_320_000);
  });

  it("supports all 3 real-world EPF calculation modes (full_basic, statutory_cap, custom)", () => {
    // Mode 1: full_basic (e.g., Basic ₹55,031 -> 12% = ₹6,604)
    const fullBasic = calculateEpfBreakdown(5_503_100, { mode: "full_basic" });
    assert.equal(fullBasic.employeeEpfCents, 660_372);
    assert.equal(fullBasic.employerAdminEdliCents, 0);
    assert.equal(
      fullBasic.employerEpfCents + fullBasic.employerEpsCents,
      fullBasic.totalEmployerCents
    );

    // Mode 2: statutory_cap with EDLI/admin (e.g., Basic ₹83,333.50 -> ₹1,800 emp, ₹1,950 er)
    const capped = calculateEpfBreakdown(8_333_350, {
      mode: "statutory_cap",
      includeAdminEdli: true,
    });
    assert.equal(capped.employeeEpfCents, 180_000);
    assert.equal(capped.employerEpsCents, 124_950);
    assert.equal(capped.employerEpfCents, 55_050);
    assert.equal(capped.employerAdminEdliCents, 15_000);
    assert.equal(capped.totalEmployerWithAdminCents, 195_000);

    // Mode 3: custom employer-configured PF amount (e.g., ₹2,360.00/mo)
    const custom = calculateEpfBreakdown(7_225_000, {
      mode: "custom",
      customAmountCents: 236_000,
    });
    assert.equal(custom.employeeEpfCents, 236_000);
    assert.equal(custom.totalEmployerCents, 236_000);
    assert.equal(
      custom.employerEpfCents + custom.employerEpsCents,
      custom.totalEmployerCents
    );
  });

  it("reconciles Form 16 FY 2025-26 rebate zero-tax case, Form 12BA, and previous employer TDS", () => {
    // Sample: Taxable Income ₹7,31,565.00 (Gross ₹8,06,565.00 - ₹75,000 std deduction) -> ₹0 tax
    const zeroTax = computeForm16TaxBreakdown({
      annualGrossCents: 80_656_500,
      tdsDeductedYtdCents: 0,
      monthsRemaining: 0,
    });
    assert.equal(zeroTax.taxableIncomeCents, 73_156_500);
    assert.equal(zeroTax.rebate87ACents, zeroTax.slabTaxCents);
    assert.equal(zeroTax.cessCents, 0);
    assert.equal(zeroTax.annualTaxProjectedCents, 0);
    assert.equal(zeroTax.taxRemainingToDeductCents, 0);

    // Higher income with previous employer TDS offset
    // Gross ₹16,86,497 - ₹75,000 std = ₹16,11,497 taxable
    const highIncome = computeForm16TaxBreakdown({
      annualGrossCents: 168_649_700,
      tdsPreviousEmployerCents: 2_000_000, // ₹20,000
      tdsDeductedYtdCents: 5_217_000, // ₹52,170
      monthsRemaining: 6,
    });
    assert.equal(highIncome.taxableIncomeCents, 161_149_700);
    assert.equal(highIncome.rebate87ACents, 0);
    assert.equal(highIncome.slabTaxCents, 12_229_940);
    assert.equal(highIncome.cessCents, 489_198);
    assert.equal(highIncome.annualTaxProjectedCents, 12_719_138);
    assert.equal(
      highIncome.taxRemainingToDeductCents,
      12_719_138 - 2_000_000 - 5_217_000
    );

    // Synced Form 16 metadata
    assert.equal(EMPLOYEE_FORM_16.employeeNumber, EMPLOYEE_PROFILE.employeeId);
    assert.equal(EMPLOYEE_FORM_16.employeeDesignation, EMPLOYEE_PROFILE.designation);
    assert.equal(EMPLOYEE_FORM_16.form16Enclosed, true);
    assert.equal(EMPLOYEE_FORM_16.form12baEnclosed, true);
    assert.equal(EMPLOYEE_FORM_16.monthlyTdsSchedule.length, 12);
    assert.equal(
      EMPLOYEE_FORM_16.monthlyTdsSchedule.filter((m) => m.projected).length,
      EMPLOYEE_FORM_16.monthsRemaining
    );
  });

  it("configures only one company-allotted Group Health (GMC) policy at ₹5,00,000 (5L)", () => {
    assert.equal(EMPLOYEE_INSURANCE_POLICIES.length, 1);
    const gmc = EMPLOYEE_INSURANCE_POLICIES[0];
    assert.equal(gmc.type, "Group Health (GMC)");
    assert.equal(gmc.sumInsuredCents, DEFAULT_GMC_SUM_INSURED_CENTS);
    assert.equal(gmc.sumInsuredCents, 50_000_000);
    assert.equal(
      gmc.employerPremiumCents,
      DEFAULT_GMC_MONTHLY_EMPLOYER_PREMIUM_CENTS * 12
    );
  });

  it("derives available Indian Financial Years strictly from date of joining", () => {
    const joinedSep2025 = getAvailableFinancialYears("2025-09-01", "2027-01-01");
    assert.deepEqual(
      joinedSep2025.map((y) => y.key),
      ["2026-27", "2025-26"]
    );
    assert.equal(joinedSep2025[0].label, "FY 2026-27");
    assert.equal(joinedSep2025[0].assessmentYear, "AY 2027-28");

    // Jan–Mar belongs to the previous FY start year
    const joinedJan2026 = getAvailableFinancialYears("2026-01-15", "2027-01-01");
    assert.deepEqual(
      joinedJan2026.map((y) => y.key),
      ["2026-27", "2025-26"]
    );

    // Multi-year span
    const multiYear = getAvailableFinancialYears("2023-07-10", "2027-01-01");
    assert.deepEqual(
      multiYear.map((y) => y.key),
      ["2026-27", "2025-26", "2024-25", "2023-24"]
    );

    // Future joining date returns empty list
    assert.deepEqual(
      getAvailableFinancialYears("2027-06-01", "2027-01-01"),
      []
    );

    // Payslip ID & period label FY mapping
    assert.equal(getFinancialYearKeyFromPayslipId("ps-2026-03"), "2025-26");
    assert.equal(getFinancialYearKeyFromPayslipId("ps-2026-04"), "2026-27");
    assert.equal(getFinancialYearKeyFromPayslipId("invalid"), null);
    assert.equal(getFinancialYearKeyFromPeriod("March 2026"), "2025-26");
    assert.equal(getFinancialYearKeyFromPeriod("April 2026"), "2026-27");
  });

  it("reconciles Form 16 for completed FY 2025-26 and ignores invalid FY query keys", () => {
    const fy2526 = getForm16ForFinancialYear("2025-26");
    assert.equal(fy2526.financialYear, "FY 2025-26");
    assert.equal(fy2526.assessmentYear, "AY 2026-27");
    assert.equal(fy2526.status, "final_issued");
    assert.equal(fy2526.monthsElapsed, 7); // Sep 2025 – Mar 2026
    assert.equal(fy2526.monthsRemaining, 0);
    assert.equal(fy2526.annualGrossCents, 7 * 11_000_000); // ₹7,70,000.00
    assert.equal(fy2526.taxableIncomeCents, 69_500_000); // ₹6,95,000.00
    assert.equal(fy2526.annualTaxProjectedCents, 0); // 87A rebate eliminates tax
    assert.equal(fy2526.tdsDeductedYtdCents, 7 * 390_000); // ₹27,300.00 deducted

    // Invalid / untrusted FY key safely falls back to active FY 2026-27
    const fallback = getForm16ForFinancialYear("1999-00");
    assert.equal(fallback.financialYear, EMPLOYEE_FORM_16.financialYear);
  });
});
