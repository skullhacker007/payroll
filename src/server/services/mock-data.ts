import type {
  WorkerSummary,
  AgentApprovalItem,
  PayrollRunSummary,
  LedgerEntryView,
  AuditLogView,
} from "@/types/domain";
import { calculatePayrollRun } from "./payroll-engine";

/**
 * SINGLE SOURCE OF TRUTH for VETANAM (India Payroll — INR).
 * All Landing Page previews, Admin Console tables, Double-Entry Ledger lines,
 * Approval amounts, and Employee Portal payslips are derived directly from
 * this dataset via calculatePayrollRun() — guaranteeing zero discrepancy.
 */

export const MOCK_WORKERS: WorkerSummary[] = [
  {
    id: "agt-calc-01",
    name: "LedgerCore Agent",
    role: "Payroll Calculation Specialist",
    department: "Payroll Ops",
    type: "agent",
    status: "active",
    compensationCents: 1_800_000, // ₹18,000.00 budget
    usageCostCents: 1_245_000, // ₹12,450.00 compute
    currency: "INR",
    autonomyLevel: "semi_autonomous",
    lastRunAt: "2027-01-01T08:40:00Z",
  },
  {
    id: "agt-comp-02",
    name: "TaxGuard Agent",
    role: "EPF, ESI, PT & TDS Analyst",
    department: "Compliance",
    type: "agent",
    status: "needs_review",
    compensationCents: 1_500_000, // ₹15,000.00 budget
    usageCostCents: 982_000, // ₹9,820.00 compute
    currency: "INR",
    autonomyLevel: "semi_autonomous",
    lastRunAt: "2027-01-01T08:15:00Z",
  },
  {
    id: "agt-audit-03",
    name: "AnomalyWatch Agent",
    role: "Internal Audit & Fraud Monitor",
    department: "Risk & Audit",
    type: "agent",
    status: "active",
    compensationCents: 1_200_000, // ₹12,000.00 budget
    usageCostCents: 634_000, // ₹6,340.00 compute
    currency: "INR",
    autonomyLevel: "autonomous",
    lastRunAt: "2027-01-01T09:00:00Z",
  },
  {
    id: "agt-ops-04",
    name: "OnboardFlow Agent",
    role: "Workforce Onboarding Coordinator",
    department: "People Ops",
    type: "agent",
    status: "active",
    compensationCents: 900_000, // ₹9,000.00 budget
    usageCostCents: 418_000, // ₹4,180.00 compute
    currency: "INR",
    autonomyLevel: "supervised",
    lastRunAt: "2026-12-31T18:20:00Z",
  },
  {
    id: "hum-exec-01",
    name: "A. Chowdary",
    role: "Founder & Approval Authority",
    department: "Executive",
    type: "human",
    status: "active",
    compensationCents: 25_000_000, // ₹2,50,000.00/mo gross
    usageCostCents: 0,
    currency: "INR",
    autonomyLevel: "autonomous",
    lastRunAt: "2027-01-01T09:05:00Z",
  },
  {
    id: "hum-emp-01",
    name: "Priya Nair",
    role: "Senior Software Engineer",
    department: "Engineering",
    type: "human",
    status: "active",
    compensationCents: 12_500_000, // ₹1,25,000.00/mo gross
    usageCostCents: 0,
    currency: "INR",
    autonomyLevel: "autonomous",
    lastRunAt: "2027-01-01T09:02:00Z",
  },
];

// India statutory rates per worker (basis points: 100 bps = 1%)
const WORKER_TDS_RATE_BPS: Record<string, number> = {
  "hum-exec-01": 2000, // 20% TDS
  // FY 2026-27 New Regime on ₹14.25L gross (₹13.50L taxable -> ₹82.5k slab + 4% cess = ₹85.8k/yr -> ₹7,150/mo)
  "hum-emp-01": 572, // 5.72% = ₹7,150.00/mo exact
};

// Fixed monthly statutory deductions in paise (EPF + Professional Tax)
const WORKER_STATUTORY_DEDUCTIONS_PAISE: Record<string, number> = {
  "hum-exec-01": 20_000, // ₹200.00 PT
  "hum-emp-01": 620_000, // ₹6,000.00 EPF (12% of ₹50k Basic) + ₹200.00 PT
};

function buildRunCalculation(periodLabel: string, workerSubset: WorkerSummary[]) {
  return calculatePayrollRun({
    periodLabel,
    currency: "INR",
    lines: workerSubset.map((w) => ({
      workerId: w.id,
      workerName: w.name,
      workerType: w.type,
      grossCents: w.type === "agent" ? w.usageCostCents : w.compensationCents,
      taxRateBps: WORKER_TDS_RATE_BPS[w.id] ?? 0,
      deductionsCents: WORKER_STATUTORY_DEDUCTIONS_PAISE[w.id] ?? 0,
    })),
  });
}

// Current monthly India payroll cycle (derived dynamically)
export const CURRENT_PERIOD_LABEL = "January 2027";
export const CURRENT_PAYROLL_CALC = buildRunCalculation(
  CURRENT_PERIOD_LABEL,
  MOCK_WORKERS
);

const DEC_CALC = buildRunCalculation("December 2026", MOCK_WORKERS);
const NOV_CALC = buildRunCalculation(
  "November 2026",
  MOCK_WORKERS.filter((w) => w.id !== "agt-ops-04")
);

export const MOCK_PAYROLL_RUNS: PayrollRunSummary[] = [
  {
    id: "run-2027-01",
    periodLabel: CURRENT_PERIOD_LABEL,
    payDate: "2027-01-31T00:00:00Z",
    status: "awaiting_approval",
    workerCount: MOCK_WORKERS.length,
    grossTotalCents: CURRENT_PAYROLL_CALC.grossTotalCents,
    taxTotalCents:
      CURRENT_PAYROLL_CALC.taxTotalCents +
      CURRENT_PAYROLL_CALC.deductionsTotalCents,
    netTotalCents: CURRENT_PAYROLL_CALC.netTotalCents,
    preparedByAgent: "LedgerCore Agent",
  },
  {
    id: "run-2026-12",
    periodLabel: "December 2026",
    payDate: "2026-12-31T00:00:00Z",
    status: "paid",
    workerCount: MOCK_WORKERS.length,
    grossTotalCents: DEC_CALC.grossTotalCents,
    taxTotalCents: DEC_CALC.taxTotalCents + DEC_CALC.deductionsTotalCents,
    netTotalCents: DEC_CALC.netTotalCents,
    preparedByAgent: "LedgerCore Agent",
  },
  {
    id: "run-2026-11",
    periodLabel: "November 2026",
    payDate: "2026-11-30T00:00:00Z",
    status: "paid",
    workerCount: MOCK_WORKERS.length - 1,
    grossTotalCents: NOV_CALC.grossTotalCents,
    taxTotalCents: NOV_CALC.taxTotalCents + NOV_CALC.deductionsTotalCents,
    netTotalCents: NOV_CALC.netTotalCents,
    preparedByAgent: "LedgerCore Agent",
  },
];

// Synchronized double-entry journal entries for the active run
export const MOCK_LEDGER_ENTRIES: LedgerEntryView[] =
  CURRENT_PAYROLL_CALC.ledgerEntries.map((entry, idx) => ({
    id: `ldg-0${idx + 1}`,
    runId: "run-2027-01",
    accountCode: entry.accountCode,
    accountName:
      entry.accountCode === "2200"
        ? "TDS Withholding Payable"
        : entry.accountCode === "2300"
          ? "EPF & PT Statutory Payable"
          : entry.accountName,
    entryType: entry.entryType,
    amountCents: entry.amountCents,
    memo: entry.memo,
    createdAt: "2027-01-01T08:41:00Z",
  }));

const execPayslip = CURRENT_PAYROLL_CALC.payslips.find(
  (p) => p.workerId === "hum-exec-01"
);

export const MOCK_APPROVALS: AgentApprovalItem[] = [
  {
    id: "apr-101",
    agentId: "agt-calc-01",
    agentName: "LedgerCore Agent",
    action: "finalize_payroll_run",
    summary:
      "January 2027 India payroll prepared with EPF, PT & TDS calculations and double-entry balanced. Ready for admin sign-off before NEFT payouts.",
    amountCents: CURRENT_PAYROLL_CALC.grossTotalCents,
    riskLevel: "high",
    status: "pending",
    createdAt: "2027-01-01T08:42:00Z",
  },
  {
    id: "apr-102",
    agentId: "agt-comp-02",
    agentName: "TaxGuard Agent",
    action: "verify_tds_regime",
    summary:
      "New vs Old Income Tax regime TDS check flagged for executive payroll line under FY 2026-27 slabs.",
    amountCents: execPayslip?.taxWithheldCents ?? 0,
    riskLevel: "medium",
    status: "pending",
    createdAt: "2027-01-01T08:18:00Z",
  },
];

// Synchronized India Employee Payslip breakdown for Priya Nair (hum-emp-01)
export const FEATURED_EMPLOYEE = MOCK_WORKERS.find(
  (w) => w.id === "hum-emp-01"
)!;

export interface DetailedPayslip {
  id: string;
  period: string;
  payDate: string;
  grossCents: number;
  basicCents: number;
  hraCents: number;
  specialAllowanceCents: number;
  bonusCents: number;
  epfCents: number;
  professionalTaxCents: number;
  tdsCents: number;
  totalDeductionsCents: number;
  netCents: number;
  status: "paid" | "awaiting_approval";
}

function buildEmployeePayslip(
  id: string,
  period: string,
  payDate: string,
  status: "paid" | "awaiting_approval",
  options?: {
    grossCents?: number;
    bonusCents?: number;
    tdsCents?: number;
  }
): DetailedPayslip {
  const grossCents = options?.grossCents ?? FEATURED_EMPLOYEE.compensationCents;
  const basicCents = Math.round(grossCents * 0.4);
  const hraCents = Math.round(basicCents * 0.5);
  const bonusCents = options?.bonusCents ?? 1_200_000;
  const specialAllowanceCents = grossCents - basicCents - hraCents - bonusCents;

  const epfCents = Math.round(basicCents * 0.12); // 12% of Basic
  const professionalTaxCents = 20_000; // ₹200.00 (State PT)
  const tdsCents =
    options?.tdsCents ??
    Math.round((grossCents * (WORKER_TDS_RATE_BPS["hum-emp-01"] ?? 0)) / 10_000);
  const totalDeductionsCents = epfCents + professionalTaxCents + tdsCents;
  const netCents = grossCents - totalDeductionsCents;

  return {
    id,
    period,
    payDate,
    grossCents,
    basicCents,
    hraCents,
    specialAllowanceCents,
    bonusCents,
    epfCents,
    professionalTaxCents,
    tdsCents,
    totalDeductionsCents,
    netCents,
    status,
  };
}

// Complete month-by-month payslip history from joining (Sep 2025) through current cycle (Jan 2027).
// Sep 2025 – Aug 2026 (12 mos): joining salary ₹1,10,000/mo gross (New Regime w/ 87A marginal relief -> ₹3,900/mo TDS).
// Sep 2026 – Jan 2027 (4 paid + 1 pending): revised salary ₹1,25,000/mo gross (FY 26-27 New Regime -> ₹7,150/mo TDS).
const PRE_HIKE_PAY_OPTIONS = {
  grossCents: 11_000_000, // ₹1,10,000.00/mo
  bonusCents: 1_000_000, // ₹10,000.00/mo
  tdsCents: 390_000, // ₹3,900.00/mo (₹13.20L gross -> ₹12.45L taxable -> ₹45k marginal relief + 4% cess = ₹46.8k/yr)
};

export const EMPLOYEE_PAYSLIPS: DetailedPayslip[] = [
  buildEmployeePayslip(
    "ps-2027-01",
    CURRENT_PERIOD_LABEL,
    "Jan 31, 2027",
    "awaiting_approval"
  ),
  buildEmployeePayslip("ps-2026-12", "December 2026", "Dec 31, 2026", "paid"),
  buildEmployeePayslip("ps-2026-11", "November 2026", "Nov 30, 2026", "paid"),
  buildEmployeePayslip("ps-2026-10", "October 2026", "Oct 31, 2026", "paid"),
  buildEmployeePayslip("ps-2026-09", "September 2026", "Sep 30, 2026", "paid"),
  buildEmployeePayslip("ps-2026-08", "August 2026", "Aug 31, 2026", "paid", PRE_HIKE_PAY_OPTIONS),
  buildEmployeePayslip("ps-2026-07", "July 2026", "Jul 31, 2026", "paid", PRE_HIKE_PAY_OPTIONS),
  buildEmployeePayslip("ps-2026-06", "June 2026", "Jun 30, 2026", "paid", PRE_HIKE_PAY_OPTIONS),
  buildEmployeePayslip("ps-2026-05", "May 2026", "May 31, 2026", "paid", PRE_HIKE_PAY_OPTIONS),
  buildEmployeePayslip("ps-2026-04", "April 2026", "Apr 30, 2026", "paid", PRE_HIKE_PAY_OPTIONS),
  buildEmployeePayslip("ps-2026-03", "March 2026", "Mar 31, 2026", "paid", PRE_HIKE_PAY_OPTIONS),
  buildEmployeePayslip("ps-2026-02", "February 2026", "Feb 28, 2026", "paid", PRE_HIKE_PAY_OPTIONS),
  buildEmployeePayslip("ps-2026-01", "January 2026", "Jan 31, 2026", "paid", PRE_HIKE_PAY_OPTIONS),
  buildEmployeePayslip("ps-2025-12", "December 2025", "Dec 31, 2025", "paid", PRE_HIKE_PAY_OPTIONS),
  buildEmployeePayslip("ps-2025-11", "November 2025", "Nov 30, 2025", "paid", PRE_HIKE_PAY_OPTIONS),
  buildEmployeePayslip("ps-2025-10", "October 2025", "Oct 31, 2025", "paid", PRE_HIKE_PAY_OPTIONS),
  buildEmployeePayslip("ps-2025-09", "September 2025", "Sep 30, 2025", "paid", PRE_HIKE_PAY_OPTIONS),
];

export const LATEST_PAID_EMPLOYEE_PAYSLIP =
  EMPLOYEE_PAYSLIPS.find((p) => p.status === "paid") ?? EMPLOYEE_PAYSLIPS[0];

export const EMPLOYEE_BANK_INFO = {
  bankName: "HDFC Bank (NEFT / IMPS)",
  accountMask: "•••• 4821",
  fullMask: "•••• •••• 4821",
  label: "HDFC •• 4821",
};

export const MOCK_AUDIT_LOGS: AuditLogView[] = [
  {
    id: "aud-01",
    actorName: "AnomalyWatch Agent",
    actorType: "agent",
    action: "run_anomaly_scan",
    resource: "payroll_run:run-2027-01",
    outcome: "success",
    timestamp: "2027-01-01T09:00:12Z",
  },
  {
    id: "aud-02",
    actorName: "LedgerCore Agent",
    actorType: "agent",
    action: "request_payout_approval",
    resource: "approval:apr-101",
    outcome: "flagged",
    timestamp: "2027-01-01T08:42:05Z",
  },
  {
    id: "aud-03",
    actorName: "TaxGuard Agent",
    actorType: "agent",
    action: "verify_tds_regime",
    resource: "approval:apr-102",
    outcome: "flagged",
    timestamp: "2027-01-01T08:18:40Z",
  },
  {
    id: "aud-04",
    actorName: "A. Chowdary",
    actorType: "human",
    action: "approve_payroll_run",
    resource: "payroll_run:run-2026-12",
    outcome: "success",
    timestamp: "2026-12-30T17:12:00Z",
  },
];
