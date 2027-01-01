import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ACTIVE_FY_KEY,
  FY_2026_27_NEW_REGIME_SLABS,
  FY_2026_27_PARAMETERS,
} from "../src/db/seed/shared";
import {
  buildRuleSetFromRows,
  calculateAnnualIncomeTax,
  calculateMonthlyEpf,
  calculateMonthlyEsi,
  calculateMonthlyPayrollBreakdown,
} from "../src/server/calculators/statutory";

const rules = buildRuleSetFromRows(
  ACTIVE_FY_KEY,
  FY_2026_27_PARAMETERS,
  FY_2026_27_NEW_REGIME_SLABS
);

describe("DB-rule-driven statutory calculator", () => {
  it("applies full Section 87A rebate when taxable income is at or below ₹12L", () => {
    // Annual gross ₹12,75,000 - ₹75,000 std deduction = ₹12,00,000 taxable
    const result = calculateAnnualIncomeTax(127_500_000, rules);
    assert.equal(result.taxableIncomeCents, 120_000_000);
    assert.equal(result.slabTaxCents, 6_000_000);
    assert.equal(result.rebate87ACents, 6_000_000);
    assert.equal(result.totalTaxCents, 0);
  });

  it("applies Section 87A marginal relief just above ₹12L taxable", () => {
    // Annual gross ₹12,85,000 -> taxable ₹12,10,000 (₹10,000 excess)
    const result = calculateAnnualIncomeTax(128_500_000, rules);
    assert.equal(result.rebate87ACents, 0);
    assert.equal(result.totalTaxCents, Math.round(1_000_000 * 1.04));
    assert.ok(result.marginalReliefCents > 0);
  });

  it("caps statutory EPF at ₹15,000 wage base and EPS at ₹1,250", () => {
    const epf = calculateMonthlyEpf(5_000_000, rules);
    assert.equal(epf.epfWageBaseCents, 1_500_000);
    assert.equal(epf.employeeEpfCents, 180_000);
    assert.equal(epf.employerEpsCents, 125_000);
    assert.equal(epf.employerEpfCents, 55_000);
    assert.equal(epf.adminEdliCents, 15_000);
  });

  it("computes ESI only when monthly gross is at or below ₹21,000", () => {
    const eligible = calculateMonthlyEsi(1_950_000, rules);
    assert.equal(eligible.applicable, true);
    assert.equal(eligible.employeeEsiCents, Math.round(1_950_000 * 0.0075));
    assert.equal(eligible.employerEsiCents, Math.round(1_950_000 * 0.0325));

    const ineligible = calculateMonthlyEsi(2_100_001, rules);
    assert.equal(ineligible.applicable, false);
    assert.equal(ineligible.employeeEsiCents, 0);
    assert.equal(ineligible.employerEsiCents, 0);
  });

  it("keeps monthly breakdown earnings and deductions balanced", () => {
    const b = calculateMonthlyPayrollBreakdown(12_500_000, rules);
    assert.equal(
      b.basicCents + b.hraCents + b.specialAllowanceCents,
      12_500_000
    );
    assert.equal(
      b.statutoryDeductionsExTdsCents + b.monthlyTdsCents,
      b.totalEmployeeDeductionsCents
    );
    assert.equal(12_500_000 - b.totalEmployeeDeductionsCents, b.netCents);
  });

  it("throws when a required statutory parameter is missing", () => {
    assert.throws(
      () => buildRuleSetFromRows(ACTIVE_FY_KEY, [], FY_2026_27_NEW_REGIME_SLABS),
      /Missing statutory parameter/
    );
  });

  it("throws when tax slabs are empty", () => {
    assert.throws(
      () => buildRuleSetFromRows(ACTIVE_FY_KEY, FY_2026_27_PARAMETERS, []),
      /No tax slabs configured/
    );
  });
});
