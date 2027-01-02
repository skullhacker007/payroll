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

export const ROLE_TO_DEPARTMENT = {
  "Founder & Approval Authority": "Executive",
  "HR Manager": "HR",
  "Software Engineer": "Engineering",
  "Operations Analyst": "Operations",
  "Finance Manager": "Finance",
  "Compliance Analyst": "Compliance",
  "Product Designer": "Design",
  "Data Analyst": "Analytics",
} as const;

export const EMPLOYEE_ROLE_OPTIONS = Object.keys(
  ROLE_TO_DEPARTMENT
) as (keyof typeof ROLE_TO_DEPARTMENT)[];

export const EMPLOYEE_DEPARTMENT_OPTIONS = Object.values(
  ROLE_TO_DEPARTMENT
) as (typeof ROLE_TO_DEPARTMENT)[keyof typeof ROLE_TO_DEPARTMENT][];

export function getDepartmentForRole(role: string): string | undefined {
  return (ROLE_TO_DEPARTMENT as Record<string, string>)[role.trim()];
}

export const RECEIVED_TYPES = [
  "Website",
  "Android",
  "iOS",
  "Digital Marketing",
  "Payroll",
  "Certification",
] as const;

export type ReceivedType = (typeof RECEIVED_TYPES)[number];

export const MONEY_SOURCES = ["Phoenix", "Payrolls"] as const;

export type MoneySource = (typeof MONEY_SOURCES)[number];

export function inferReceivedType(
  entry: Pick<FinanceEntryRecord, "scope" | "partyName" | "description" | "clientId">
): ReceivedType {
  const text = `${entry.partyName} ${entry.description ?? ""}`.toLowerCase();
  if (entry.scope === "payroll" || entry.clientId || /\bpayrol{1,2}s?\b/.test(text)) {
    return "Payroll";
  }
  if (/\bios\b|iphone|ipad|apple/.test(text)) return "iOS";
  if (/android|play\s*store/.test(text)) return "Android";
  if (/digital\s*marketing|\bseo\b|\bads?\b|social\s*media|campaign/.test(text)) {
    return "Digital Marketing";
  }
  if (/certif|course|training|exam/.test(text)) return "Certification";
  return "Website";
}

export function inferMoneySource(
  scope: FinanceEntryRecord["scope"],
  categoryOrType?: string
): MoneySource {
  if (
    scope === "payroll" ||
    categoryOrType === "Payrolls" ||
    categoryOrType === "Payroll"
  ) {
    return "Payrolls";
  }
  return "Phoenix";
}

export const PAID_CATEGORIES = [
  "Payrolls",
  "Assets",
  "Salaries",
  "Maintenance",
] as const;

export type PaidCategory = (typeof PAID_CATEGORIES)[number];

export interface ReceivedRow {
  key: string;
  name: string;
  type: ReceivedType;
  source: MoneySource;
  receivedCents: number;
  pendingCents: number;
  latestDate: string | null;
  isCompany: boolean;
}

export interface ExtraReceivedItem {
  id: string;
  name: string;
  type: ReceivedType;
  source: MoneySource;
  amountCents: number;
  pendingCents: number;
  entryDate?: string;
}

export interface PaidRow {
  category: PaidCategory;
  source: MoneySource;
  paidCents: number;
  pendingCents: number;
  latestDate: string | null;
}

export interface ExtraPaidItem {
  id: string;
  category: PaidCategory;
  amountCents: number;
  pendingCents: number;
  entryDate?: string;
}

export type DateFilterMode = "all" | "month" | "year" | "fy" | "custom";

export type DateFilterPreset =
  | "all"
  | "this_month"
  | "last_month"
  | "this_fy"
  | "last_fy";

export interface DateFilterState {
  mode: DateFilterMode;
  month: string; // YYYY-MM
  year: string; // YYYY
  fy: string; // e.g. "2026-27" (Apr 2026 – Mar 2027)
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

function formatFyString(startYear: number): string {
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

export function getDefaultDateFilter(now: Date = new Date()): DateFilterState {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const fyStart = now.getMonth() >= 3 ? y : y - 1;
  return {
    mode: "all",
    month: `${y}-${m}`,
    year: String(y),
    fy: formatFyString(fyStart),
    from: "",
    to: "",
  };
}

export function getDateFilterPreset(
  preset: DateFilterPreset,
  now: Date = new Date()
): DateFilterState {
  const base = getDefaultDateFilter(now);
  if (preset === "all") return { ...base, mode: "all" };
  if (preset === "this_month") return { ...base, mode: "month" };
  if (preset === "last_month") {
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const py = prev.getFullYear();
    const pm = String(prev.getMonth() + 1).padStart(2, "0");
    return { ...base, mode: "month", month: `${py}-${pm}`, year: String(py) };
  }
  const fyStart = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  if (preset === "this_fy") {
    return { ...base, mode: "fy", fy: formatFyString(fyStart) };
  }
  return { ...base, mode: "fy", fy: formatFyString(fyStart - 1) };
}

export function getNormalizedCustomRange(
  from: string,
  to: string
): { from: string; to: string } {
  if (from && to && from > to) return { from: to, to: from };
  return { from, to };
}

const MONTH_NAMES_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function formatShortIsoDate(dateKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return dateKey;
  const monthIdx = Number.parseInt(match[2], 10) - 1;
  const day = Number.parseInt(match[3], 10);
  const month = MONTH_NAMES_SHORT[monthIdx] ?? match[2];
  return `${day} ${month} ${match[1]}`;
}

export function formatDateFilterLabel(filter: DateFilterState): string {
  if (filter.mode === "all") return "All Time";
  if (filter.mode === "month") {
    const match = /^(\d{4})-(\d{2})$/.exec(filter.month);
    if (!match) return "Select month";
    const monthIdx = Number.parseInt(match[2], 10) - 1;
    const month = MONTH_NAMES_SHORT[monthIdx] ?? match[2];
    return `${month} ${match[1]}`;
  }
  if (filter.mode === "year") {
    return /^\d{4}$/.test(filter.year) ? filter.year : "Select year";
  }
  if (filter.mode === "fy") {
    const startYear = Number.parseInt(filter.fy.slice(0, 4), 10);
    if (!Number.isFinite(startYear)) return "Select FY";
    return `FY ${filter.fy} (Apr ${startYear} – Mar ${startYear + 1})`;
  }
  const { from, to } = getNormalizedCustomRange(filter.from, filter.to);
  if (from && to) return `${formatShortIsoDate(from)} – ${formatShortIsoDate(to)}`;
  if (from) return `From ${formatShortIsoDate(from)}`;
  if (to) return `Until ${formatShortIsoDate(to)}`;
  return "Custom range";
}

export function matchesDateFilter(
  isoDate: string | null | undefined,
  filter: DateFilterState
): boolean {
  if (filter.mode === "all") return true;
  if (!isoDate) return false;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return false;
  const dateKey = parsed.toISOString().slice(0, 10); // YYYY-MM-DD

  if (filter.mode === "month") {
    return Boolean(filter.month) && dateKey.slice(0, 7) === filter.month;
  }
  if (filter.mode === "year") {
    return Boolean(filter.year) && dateKey.slice(0, 4) === filter.year;
  }
  if (filter.mode === "fy") {
    const startYear = Number.parseInt(filter.fy.slice(0, 4), 10);
    if (!Number.isFinite(startYear)) return true;
    const startKey = `${startYear}-04-01`;
    const endKey = `${startYear + 1}-03-31`;
    return dateKey >= startKey && dateKey <= endKey;
  }
  if (filter.mode === "custom") {
    const { from, to } = getNormalizedCustomRange(filter.from, filter.to);
    if (from && dateKey < from) return false;
    if (to && dateKey > to) return false;
    return true;
  }
  return true;
}

function pickLatestDate(a: string | null | undefined, b: string | null | undefined): string | null {
  if (!a) return b ?? null;
  if (!b) return a;
  return new Date(b).getTime() >= new Date(a).getTime() ? b : a;
}

const safeMinor = (val: unknown) =>
  typeof val === "number" && Number.isFinite(val) ? val : 0;

export function inferPaidCategory(
  entry: Pick<FinanceEntryRecord, "scope" | "partyName" | "description">
): PaidCategory {
  if (entry.scope === "payroll") return "Payrolls";
  const text = `${entry.partyName} ${entry.description ?? ""}`;
  if (/asset|laptop|hardware|furniture/i.test(text)) return "Assets";
  if (/maint|rent|utilit|repair|cloud|vendor|compliance|hosting/i.test(text)) {
    return "Maintenance";
  }
  return "Salaries";
}

export function buildReceivedRows(
  financeEntries: readonly FinanceEntryRecord[],
  extraReceived: readonly ExtraReceivedItem[] = []
): {
  rows: ReceivedRow[];
  totalReceivedCents: number;
  totalPendingCents: number;
} {
  const byKey = new Map<string, ReceivedRow>();
  for (const entry of financeEntries) {
    const isReceived = entry.entryType === "received";
    const isPending =
      entry.entryType === "pending_receivable" && entry.status === "open";
    if (!isReceived && !isPending) continue;
    const isCompany = entry.scope === "company" || !entry.clientId;
    const name = isCompany
      ? "AA Infotech"
      : (entry.clientName ?? entry.partyName);
    const type = inferReceivedType(entry);
    const source = inferMoneySource(entry.scope, type);
    const key = `${name}::${type}::${source}`;
    const existing = byKey.get(key);
    byKey.set(key, {
      key,
      name,
      type,
      source,
      receivedCents:
        (existing?.receivedCents ?? 0) + (isReceived ? safeMinor(entry.amountCents) : 0),
      pendingCents:
        (existing?.pendingCents ?? 0) + (isPending ? safeMinor(entry.amountCents) : 0),
      latestDate: pickLatestDate(existing?.latestDate, entry.entryDate),
      isCompany: source === "Phoenix",
    });
  }
  for (const item of extraReceived) {
    const key = `${item.name}::${item.type}::${item.source}`;
    const existing = byKey.get(key);
    byKey.set(key, {
      key,
      name: item.name,
      type: item.type,
      source: item.source,
      receivedCents: (existing?.receivedCents ?? 0) + safeMinor(item.amountCents),
      pendingCents: (existing?.pendingCents ?? 0) + safeMinor(item.pendingCents),
      latestDate: pickLatestDate(existing?.latestDate, item.entryDate),
      isCompany: item.source === "Phoenix",
    });
  }
  const rows = Array.from(byKey.values()).sort(
    (a, b) => b.receivedCents - a.receivedCents || b.pendingCents - a.pendingCents
  );
  return {
    rows,
    totalReceivedCents: rows.reduce((sum, r) => sum + r.receivedCents, 0),
    totalPendingCents: rows.reduce((sum, r) => sum + r.pendingCents, 0),
  };
}

export function buildPaidRows(
  financeEntries: readonly FinanceEntryRecord[],
  extraPaid: readonly ExtraPaidItem[] = []
): {
  rows: PaidRow[];
  totalPaidCents: number;
  totalPendingCents: number;
} {
  const byCategory = new Map<
    PaidCategory,
    { paidCents: number; pendingCents: number; latestDate: string | null }
  >(
    PAID_CATEGORIES.map((category) => [
      category,
      { paidCents: 0, pendingCents: 0, latestDate: null },
    ])
  );
  for (const entry of financeEntries) {
    const isPaid = entry.entryType === "paid";
    const isPending =
      entry.entryType === "pending_payable" && entry.status === "open";
    if (!isPaid && !isPending) continue;
    const cat = inferPaidCategory(entry);
    const existing = byCategory.get(cat) ?? {
      paidCents: 0,
      pendingCents: 0,
      latestDate: null,
    };
    byCategory.set(cat, {
      paidCents: existing.paidCents + (isPaid ? safeMinor(entry.amountCents) : 0),
      pendingCents:
        existing.pendingCents + (isPending ? safeMinor(entry.amountCents) : 0),
      latestDate: pickLatestDate(existing.latestDate, entry.entryDate),
    });
  }
  for (const item of extraPaid) {
    const existing = byCategory.get(item.category) ?? {
      paidCents: 0,
      pendingCents: 0,
      latestDate: null,
    };
    byCategory.set(item.category, {
      paidCents: existing.paidCents + safeMinor(item.amountCents),
      pendingCents: existing.pendingCents + safeMinor(item.pendingCents),
      latestDate: pickLatestDate(existing.latestDate, item.entryDate),
    });
  }
  const rows: PaidRow[] = PAID_CATEGORIES.map((category) => {
    const totals = byCategory.get(category) ?? {
      paidCents: 0,
      pendingCents: 0,
      latestDate: null,
    };
    return {
      category,
      source: inferMoneySource(category === "Payrolls" ? "payroll" : "company", category),
      paidCents: totals.paidCents,
      pendingCents: totals.pendingCents,
      latestDate: totals.latestDate,
    };
  });
  return {
    rows,
    totalPaidCents: rows.reduce((sum, r) => sum + r.paidCents, 0),
    totalPendingCents: rows.reduce((sum, r) => sum + r.pendingCents, 0),
  };
}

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

export function computeCapitalRollover(input: {
  openingCapitalCents: number;
  assetInvestedCents: number;
  totalProfitCents: number;
  allocatedToNextYearCents: number;
  interestEarnedCents?: number;
  additionalInvestmentCents?: number;
}): {
  openingCapitalCents: number;
  assetInvestedCents: number;
  remainingCapitalCents: number;
  excessFundedCents: number;
  interestEarnedCents: number;
  additionalInvestmentCents: number;
  allocatedToNextYearCents: number;
  finalProfitCents: number;
  nextYearOpeningCapitalCents: number;
} {
  const openingCapitalCents = Math.max(0, safeMinor(input.openingCapitalCents));
  const assetInvestedCents = Math.max(0, safeMinor(input.assetInvestedCents));
  const rawRemaining = openingCapitalCents - assetInvestedCents;
  const remainingCapitalCents = Math.max(0, rawRemaining);
  const excessFundedCents = Math.max(0, -rawRemaining);
  const interestEarnedCents = Math.max(0, safeMinor(input.interestEarnedCents));
  const additionalInvestmentCents = Math.max(
    0,
    safeMinor(input.additionalInvestmentCents)
  );
  const maxAllocatableCents = Math.max(0, safeMinor(input.totalProfitCents));
  const allocatedToNextYearCents = Math.min(
    Math.max(0, safeMinor(input.allocatedToNextYearCents)),
    maxAllocatableCents
  );
  const finalProfitCents =
    safeMinor(input.totalProfitCents) - allocatedToNextYearCents;
  const nextYearOpeningCapitalCents =
    remainingCapitalCents +
    allocatedToNextYearCents +
    interestEarnedCents +
    additionalInvestmentCents;

  return {
    openingCapitalCents,
    assetInvestedCents,
    remainingCapitalCents,
    excessFundedCents,
    interestEarnedCents,
    additionalInvestmentCents,
    allocatedToNextYearCents,
    finalProfitCents,
    nextYearOpeningCapitalCents,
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
