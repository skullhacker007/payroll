import type {
  AssetRecord,
  ClientAccount,
  FinanceEntryRecord,
  InvestmentRecord,
  OwnerFinancialSummary,
  RecruitmentStage,
  SalaryRangeBucket,
  WorkerSummary,
} from "@/types/domain";

export const DIRECT_EMPLOYER_NAME = "Dot Phoenix Solutions";

export const SALARY_RANGE_DEFINITIONS: readonly {
  id: SalaryRangeBucket["id"];
  label: string;
  minCents: number;
  maxCents: number | null;
}[] = [
  { id: "0-25k", label: "₹0 – ₹25K", minCents: 0, maxCents: 2_500_000 },
  { id: "25k-50k", label: "₹25K – ₹50K", minCents: 2_500_001, maxCents: 5_000_000 },
  { id: "50k-1l", label: "₹50K – ₹1L", minCents: 5_000_001, maxCents: 10_000_000 },
  { id: "1l-1.5l", label: "₹1L – ₹1.5L", minCents: 10_000_001, maxCents: 15_000_000 },
  { id: "gt-1.5l", label: "> ₹1.5L", minCents: 15_000_001, maxCents: null },
];

export function computeSalaryRangeBuckets(
  employees: Pick<WorkerSummary, "compensationCents">[]
): SalaryRangeBucket[] {
  const total = employees.length;
  return SALARY_RANGE_DEFINITIONS.map((def) => {
    const matching = employees.filter((emp) => {
      const comp = Math.max(0, emp.compensationCents);
      if (def.maxCents === null) return comp >= def.minCents;
      return comp >= def.minCents && comp <= def.maxCents;
    });
    const count = matching.length;
    const totalMonthlyCents = matching.reduce(
      (sum, emp) => sum + Math.max(0, emp.compensationCents),
      0
    );
    return {
      id: def.id,
      label: def.label,
      count,
      sharePct: total > 0 ? Math.round((count / total) * 100) : 0,
      totalMonthlyCents,
    };
  });
}

export function computeOwnerFinancialSummary(input: {
  employees: Pick<WorkerSummary, "clientId" | "compensationCents">[];
  clients: Pick<ClientAccount, "id" | "status" | "monthlyRetainerCents">[];
  investments: Pick<InvestmentRecord, "amountCents">[];
  assets: Pick<AssetRecord, "assetClass" | "currentValueCents" | "purchaseValueCents">[];
  financeEntries: Pick<FinanceEntryRecord, "scope" | "entryType" | "amountCents" | "status">[];
}): OwnerFinancialSummary {
  const sumEntries = (
    scope: FinanceEntryRecord["scope"],
    entryType: FinanceEntryRecord["entryType"],
    onlyOpen = false
  ) =>
    input.financeEntries
      .filter(
        (e) =>
          e.scope === scope &&
          e.entryType === entryType &&
          (!onlyOpen || e.status === "open")
      )
      .reduce((sum, e) => sum + Math.max(0, e.amountCents), 0);

  const payrollReceivedCents = sumEntries("payroll", "received");
  const payrollPaidCents = sumEntries("payroll", "paid");
  const payrollPendingFromClientCents = sumEntries("payroll", "pending_receivable", true);
  const payrollPendingToCandidateCents = sumEntries("payroll", "pending_payable", true);
  const payrollRevenueCents = payrollReceivedCents + payrollPendingFromClientCents;
  const payrollNetMarginCents =
    payrollRevenueCents - payrollPaidCents - payrollPendingToCandidateCents;

  const payrollEmployees = input.employees.filter((e) => Boolean(e.clientId));
  const phoenixEmployees = input.employees.filter((e) => !e.clientId);
  const payrollMonthlySalaryCents = payrollEmployees.reduce(
    (sum, e) => sum + Math.max(0, e.compensationCents),
    0
  );
  const phoenixMonthlySalaryCents = phoenixEmployees.reduce(
    (sum, e) => sum + Math.max(0, e.compensationCents),
    0
  );

  const capitalInvestmentCents = input.investments.reduce(
    (sum, inv) => sum + Math.max(0, inv.amountCents),
    0
  );
  const assetPurchaseTotalCents = input.assets.reduce(
    (sum, asset) => sum + Math.max(0, asset.purchaseValueCents),
    0
  );
  // Only asset purchases count as investment (no payroll, no double-counting bank capital).
  const totalInvestmentCents = assetPurchaseTotalCents;

  const companyReceivedCents = sumEntries("company", "received");
  const companyPaidCents = sumEntries("company", "paid");
  const companyPendingReceivableCents = sumEntries("company", "pending_receivable", true);
  const companyHoldPayableCents = sumEntries("company", "pending_payable", true);
  const companyExpenditureCents = companyPaidCents + companyHoldPayableCents;
  const totalExpenditureCents =
    companyExpenditureCents + payrollPaidCents + payrollPendingToCandidateCents;
  const currentAccountBalanceCents =
    capitalInvestmentCents +
    companyReceivedCents +
    payrollReceivedCents -
    assetPurchaseTotalCents -
    companyPaidCents -
    payrollPaidCents;

  const companyDirectRevenueCents = companyReceivedCents + companyPendingReceivableCents;
  const companyRevenueCents = companyDirectRevenueCents + payrollRevenueCents;
  const companyTotalProfitCents = companyRevenueCents - totalExpenditureCents;

  const assetValue = (asset: Pick<AssetRecord, "currentValueCents" | "purchaseValueCents">) =>
    asset.currentValueCents > 0 ? asset.currentValueCents : Math.max(0, asset.purchaseValueCents);

  const computers = input.assets.filter((a) => a.assetClass === "computer");
  const movable = input.assets.filter((a) => a.assetClass === "movable");
  const immovable = input.assets.filter((a) => a.assetClass === "immovable");

  const computersValueCents = computers.reduce((sum, a) => sum + assetValue(a), 0);
  const movableAssetsValueCents = movable.reduce((sum, a) => sum + assetValue(a), 0);
  const immovableAssetsValueCents = immovable.reduce((sum, a) => sum + assetValue(a), 0);

  return {
    payrollReceivedCents,
    payrollPaidCents,
    payrollPendingFromClientCents,
    payrollPendingToCandidateCents,
    payrollRevenueCents,
    payrollNetMarginCents,
    clientCount: input.clients.length,
    payrollEmployeesCount: payrollEmployees.length,
    phoenixEmployeesCount: phoenixEmployees.length,
    payrollMonthlySalaryCents,
    phoenixMonthlySalaryCents,
    totalMonthlySalaryCents: payrollMonthlySalaryCents + phoenixMonthlySalaryCents,
    capitalInvestmentCents,
    assetPurchaseTotalCents,
    totalInvestmentCents,
    companyReceivedCents,
    companyPaidCents,
    companyPendingReceivableCents,
    companyHoldPayableCents,
    currentAccountBalanceCents,
    companyExpenditureCents,
    totalExpenditureCents,
    companyRevenueCents,
    companyTotalProfitCents,
    computersCount: computers.length,
    computersValueCents,
    movableAssetsCount: movable.length,
    movableAssetsValueCents,
    immovableAssetsCount: immovable.length,
    immovableAssetsValueCents,
    totalAssetsCount: input.assets.length,
    totalAssetsValueCents:
      computersValueCents + movableAssetsValueCents + immovableAssetsValueCents,
  };
}

export const RECRUITMENT_STAGES: readonly RecruitmentStage[] = [
  "applied",
  "screening",
  "interview",
  "offer",
  "hired",
];

export function getNextRecruitmentStage(
  stage: RecruitmentStage
): RecruitmentStage | null {
  const idx = RECRUITMENT_STAGES.indexOf(stage);
  if (idx === -1 || idx >= RECRUITMENT_STAGES.length - 1) return null;
  return RECRUITMENT_STAGES[idx + 1];
}

/**
 * Single shared estimator for HR payroll preview lines (no hardcoded names).
 * Uses monthly gross slabs for TDS estimate and statutory EPF/PT share (4.8%).
 */
export function estimateMonthlyPayrollLine(grossCents: number): {
  grossCents: number;
  taxRateBps: number;
  tdsCents: number;
  statutoryCents: number;
  netCents: number;
} {
  const safeGross = Math.max(0, Math.round(grossCents));
  const taxRateBps =
    safeGross >= 20_000_000
      ? 2000
      : safeGross >= 10_000_000
        ? 1000
        : safeGross >= 5_000_000
          ? 500
          : 0;
  const tdsCents = Math.round((safeGross * taxRateBps) / 10_000);
  const statutoryCents = Math.round(safeGross * 0.048);
  const netCents = Math.max(0, safeGross - tdsCents - statutoryCents);
  return { grossCents: safeGross, taxRateBps, tdsCents, statutoryCents, netCents };
}
