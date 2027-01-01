import type { CalculatePayrollRequest } from "@/lib/validators/payroll";

export interface CalculatedPayslip {
  workerId: string;
  workerName: string;
  workerType: "agent" | "human";
  grossCents: number;
  taxWithheldCents: number;
  deductionsCents: number;
  netCents: number;
}

export interface BalancedLedgerLine {
  accountCode: string;
  accountName: string;
  entryType: "debit" | "credit";
  amountCents: number;
  memo: string;
}

export interface PayrollCalculationResult {
  periodLabel: string;
  currency: string;
  grossTotalCents: number;
  taxTotalCents: number;
  deductionsTotalCents: number;
  netTotalCents: number;
  payslips: CalculatedPayslip[];
  ledgerEntries: BalancedLedgerLine[];
  isBalanced: boolean;
}

/**
 * Pure, deterministic payroll calculator with double-entry ledger output.
 * All money values are represented strictly as integer minor units (cents).
 */
export function calculatePayrollRun(
  input: CalculatePayrollRequest
): PayrollCalculationResult {
  const payslips: CalculatedPayslip[] = input.lines.map((line) => {
    const taxWithheldCents =
      line.workerType === "agent"
        ? 0
        : Math.round((line.grossCents * line.taxRateBps) / 10_000);
    const netCents = Math.max(
      0,
      line.grossCents - taxWithheldCents - line.deductionsCents
    );

    return {
      workerId: line.workerId,
      workerName: line.workerName,
      workerType: line.workerType,
      grossCents: line.grossCents,
      taxWithheldCents,
      deductionsCents: line.deductionsCents,
      netCents,
    };
  });

  const grossTotalCents = payslips.reduce((sum, p) => sum + p.grossCents, 0);
  const taxTotalCents = payslips.reduce((sum, p) => sum + p.taxWithheldCents, 0);
  const deductionsTotalCents = payslips.reduce(
    (sum, p) => sum + p.deductionsCents,
    0
  );
  const netTotalCents = payslips.reduce((sum, p) => sum + p.netCents, 0);

  const ledgerEntries: BalancedLedgerLine[] = [
    {
      accountCode: "5100",
      accountName: "Payroll & Agent Compute Expense",
      entryType: "debit",
      amountCents: grossTotalCents,
      memo: `Gross payroll expense — ${input.periodLabel}`,
    },
    {
      accountCode: "2100",
      accountName: "Net Payroll Payable",
      entryType: "credit",
      amountCents: netTotalCents,
      memo: `Net disbursements queued — ${input.periodLabel}`,
    },
  ];

  if (taxTotalCents > 0) {
    ledgerEntries.push({
      accountCode: "2200",
      accountName: "Tax Withholding Payable",
      entryType: "credit",
      amountCents: taxTotalCents,
      memo: `Withheld payroll taxes — ${input.periodLabel}`,
    });
  }

  if (deductionsTotalCents > 0) {
    ledgerEntries.push({
      accountCode: "2300",
      accountName: "Benefits & Deductions Payable",
      entryType: "credit",
      amountCents: deductionsTotalCents,
      memo: `Employee deductions payable — ${input.periodLabel}`,
    });
  }

  const debitSum = ledgerEntries
    .filter((entry) => entry.entryType === "debit")
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  const creditSum = ledgerEntries
    .filter((entry) => entry.entryType === "credit")
    .reduce((sum, entry) => sum + entry.amountCents, 0);

  return {
    periodLabel: input.periodLabel,
    currency: input.currency,
    grossTotalCents,
    taxTotalCents,
    deductionsTotalCents,
    netTotalCents,
    payslips,
    ledgerEntries,
    isBalanced: debitSum === creditSum,
  };
}
