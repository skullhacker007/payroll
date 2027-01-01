export type WorkerType = "agent" | "human";

export type WorkerStatus = "active" | "paused" | "needs_review";

export type PayrollRunStatus =
  | "draft"
  | "awaiting_approval"
  | "approved"
  | "processing"
  | "paid"
  | "failed";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export type LedgerEntryType = "debit" | "credit";

export interface WorkerSummary {
  id: string;
  name: string;
  role: string;
  department: string;
  type: WorkerType;
  status: WorkerStatus;
  /** Base pay or monthly budget allocation in minor units (cents) */
  compensationCents: number;
  /** Compute/API spend in cents for agent workers, or 0 for humans */
  usageCostCents: number;
  currency: string;
  autonomyLevel: "supervised" | "semi_autonomous" | "autonomous";
  lastRunAt: string;
}

export interface AgentApprovalItem {
  id: string;
  agentId: string;
  agentName: string;
  action: string;
  summary: string;
  amountCents: number;
  riskLevel: "low" | "medium" | "high";
  status: ApprovalStatus;
  createdAt: string;
}

export interface PayrollRunSummary {
  id: string;
  periodLabel: string;
  payDate: string;
  status: PayrollRunStatus;
  workerCount: number;
  grossTotalCents: number;
  taxTotalCents: number;
  netTotalCents: number;
  preparedByAgent: string;
}

export interface LedgerEntryView {
  id: string;
  runId: string;
  accountCode: string;
  accountName: string;
  entryType: LedgerEntryType;
  amountCents: number;
  memo: string;
  createdAt: string;
}

export interface AuditLogView {
  id: string;
  actorName: string;
  actorType: WorkerType | "system";
  action: string;
  resource: string;
  outcome: "success" | "blocked" | "flagged";
  timestamp: string;
}
