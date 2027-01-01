import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatCurrency } from "../src/lib/utils";
import {
  CURRENT_PAYROLL_CALC,
  EMPLOYEE_PAYSLIPS,
  FEATURED_EMPLOYEE,
  LATEST_PAID_EMPLOYEE_PAYSLIP,
  MOCK_APPROVALS,
  MOCK_LEDGER_ENTRIES,
  MOCK_PAYROLL_RUNS,
} from "../src/server/services/mock-data";
import { calculatePayrollRun } from "../src/server/services/payroll-engine";

describe("Payroll Engine & Data Synchronization", () => {
  it("calculates balanced double-entry ledger with exact integer paise math", () => {
    const result = calculatePayrollRun({
      periodLabel: "Test Cycle",
      currency: "INR",
      lines: [
        {
          workerId: "emp-1",
          workerName: "Test Employee",
          workerType: "human",
          grossCents: 10_000_000, // ₹1,00,000.00
          taxRateBps: 1000, // 10%
          deductionsCents: 500_000, // ₹5,000.00
        },
        {
          workerId: "agt-1",
          workerName: "Test Agent",
          workerType: "agent",
          grossCents: 500_000, // ₹5,000.00
          taxRateBps: 2000, // agents must have 0 tax withheld
          deductionsCents: 0,
        },
      ],
    });

    assert.equal(result.isBalanced, true);
    assert.equal(result.grossTotalCents, 10_500_000);
    assert.equal(result.taxTotalCents, 1_000_000);
    assert.equal(result.deductionsTotalCents, 500_000);
    assert.equal(result.netTotalCents, 9_000_000);
    assert.equal(result.payslips[1].taxWithheldCents, 0);

    const debits = result.ledgerEntries
      .filter((e) => e.entryType === "debit")
      .reduce((s, e) => s + e.amountCents, 0);
    const credits = result.ledgerEntries
      .filter((e) => e.entryType === "credit")
      .reduce((s, e) => s + e.amountCents, 0);
    assert.equal(debits, credits);
  });

  it("clamps net pay at zero when deductions exceed gross", () => {
    const result = calculatePayrollRun({
      periodLabel: "Edge Case",
      currency: "INR",
      lines: [
        {
          workerId: "emp-edge",
          workerName: "Edge Worker",
          workerType: "human",
          grossCents: 100_000,
          taxRateBps: 5000,
          deductionsCents: 80_000,
        },
      ],
    });

    assert.equal(result.payslips[0].netCents, 0);
  });

  it("keeps MOCK_PAYROLL_RUNS, MOCK_LEDGER_ENTRIES, and MOCK_APPROVALS synchronized", () => {
    const currentRun = MOCK_PAYROLL_RUNS[0];
    assert.equal(currentRun.grossTotalCents, CURRENT_PAYROLL_CALC.grossTotalCents);
    assert.equal(currentRun.netTotalCents, CURRENT_PAYROLL_CALC.netTotalCents);
    assert.equal(
      currentRun.taxTotalCents,
      CURRENT_PAYROLL_CALC.taxTotalCents + CURRENT_PAYROLL_CALC.deductionsTotalCents
    );

    const debits = MOCK_LEDGER_ENTRIES.filter((e) => e.entryType === "debit").reduce(
      (s, e) => s + e.amountCents,
      0
    );
    const credits = MOCK_LEDGER_ENTRIES.filter((e) => e.entryType === "credit").reduce(
      (s, e) => s + e.amountCents,
      0
    );
    assert.equal(debits, credits);
    assert.equal(MOCK_APPROVALS[0].amountCents, currentRun.grossTotalCents);
  });

  it("synchronizes Priya Nair payslip across landing page, admin run, and ESS portal", () => {
    const runSlip = CURRENT_PAYROLL_CALC.payslips.find(
      (p) => p.workerId === FEATURED_EMPLOYEE.id
    );
    assert.ok(runSlip);

    const ps = LATEST_PAID_EMPLOYEE_PAYSLIP;
    const earningsSum =
      ps.basicCents + ps.hraCents + ps.specialAllowanceCents + ps.bonusCents;
    const deductionsSum = ps.epfCents + ps.professionalTaxCents + ps.tdsCents;

    assert.equal(earningsSum, ps.grossCents);
    assert.equal(deductionsSum, ps.totalDeductionsCents);
    assert.equal(ps.grossCents - ps.totalDeductionsCents, ps.netCents);
    assert.equal(ps.grossCents, runSlip.grossCents);
    assert.equal(ps.netCents, runSlip.netCents);
    assert.equal(ps.tdsCents, runSlip.taxWithheldCents);
    assert.equal(EMPLOYEE_PAYSLIPS[0].status, "awaiting_approval");
  });

  it("formats INR values with rupee symbol and en-IN lakh grouping", () => {
    assert.equal(formatCurrency(12_500_000), "₹1,25,000.00");
    assert.equal(formatCurrency(40_779_000), "₹4,07,790.00");
    assert.equal(formatCurrency(0), "₹0.00");
  });
});
