import { asc, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type {
  AssetRecord,
  AuditLogView,
  CandidateRecord,
  ClientAccount,
  DepartmentSummary,
  FinanceEntryRecord,
  InvestmentRecord,
  JobRequisition,
  LeaveRequestRecord,
  LedgerEntryView,
  OwnerFinancialSummary,
  PayrollRunSummary,
  SalaryRangeBucket,
  StatutoryDeadline,
  WorkerSummary,
} from "@/types/domain";

import {
  RECRUITMENT_STAGES,
  computeOwnerFinancialSummary,
  computeSalaryRangeBuckets,
  getNextRecruitmentStage,
} from "@/lib/admin-constants";

export const DEFAULT_ORG_SLUG = "vetanam-india";
export { RECRUITMENT_STAGES, getNextRecruitmentStage };

export interface AdminApprovalItem {
  id: string;
  submittedBy: string;
  department: string;
  action: string;
  summary: string;
  amountCents: number;
  riskLevel: "low" | "medium" | "high";
  status: "pending" | "approved" | "rejected";
  payrollRunId: string | null;
  createdAt: string;
}

export interface AdminDashboardSnapshot {
  organizationId: string;
  periodLabel: string;
  employees: WorkerSummary[];
  approvals: AdminApprovalItem[];
  payrollRuns: PayrollRunSummary[];
  ledgerEntries: LedgerEntryView[];
  auditLogs: AuditLogView[];
  requisitions: JobRequisition[];
  candidates: CandidateRecord[];
  clients: ClientAccount[];
  leaveRequests: LeaveRequestRecord[];
  statutoryDeadlines: StatutoryDeadline[];
  departments: DepartmentSummary[];
  investments: InvestmentRecord[];
  assets: AssetRecord[];
  financeEntries: FinanceEntryRecord[];
  ownerSummary: OwnerFinancialSummary;
  salaryRanges: {
    all: SalaryRangeBucket[];
    payroll: SalaryRangeBucket[];
    phoenix: SalaryRangeBucket[];
  };
  summary: {
    currentGrossCents: number;
    currentTaxAndDeductionsCents: number;
    currentNetCents: number;
    debitTotalCents: number;
    creditTotalCents: number;
    ledgerBalanced: boolean;
    totalEmployees: number;
    directEmployeesCount: number;
    assignedEmployeesCount: number;
    pendingPayrollApprovalsCount: number;
    pendingLeavesCount: number;
    pendingApprovalsCount: number;
    openPositionsCount: number;
    activeClientsCount: number;
    monthlyClientRetainerCents: number;
    managedEmployeesCount: number;
  };
}

export function buildDepartmentSummaries(
  employees: WorkerSummary[]
): DepartmentSummary[] {
  const byDept = new Map<string, DepartmentSummary>();

  for (const emp of employees) {
    const existing = byDept.get(emp.department) ?? {
      department: emp.department,
      headcount: 0,
      monthlyCostCents: 0,
    };
    existing.headcount += 1;
    existing.monthlyCostCents += emp.compensationCents;
    byDept.set(emp.department, existing);
  }

  return Array.from(byDept.values()).sort(
    (a, b) => b.monthlyCostCents - a.monthlyCostCents
  );
}

let cachedOrgId: string | null = null;

export async function getPrimaryOrganizationId(): Promise<string> {
  if (cachedOrgId) return cachedOrgId;

  const db = getDb();
  const [org] = await db
    .select({ id: schema.organizations.id })
    .from(schema.organizations)
    .where(eq(schema.organizations.slug, DEFAULT_ORG_SLUG))
    .limit(1);

  if (org) {
    cachedOrgId = org.id;
    return org.id;
  }

  const [firstOrg] = await db
    .select({ id: schema.organizations.id })
    .from(schema.organizations)
    .limit(1);
  if (!firstOrg) {
    throw new Error("No organization found in database. Run seed script.");
  }
  cachedOrgId = firstOrg.id;
  return firstOrg.id;
}

export async function recordAdminAudit(params: {
  organizationId: string;
  actorName: string;
  action: string;
  resource: string;
  outcome: "success" | "blocked" | "flagged";
  metadata?: Record<string, unknown>;
}) {
  const db = getDb();
  await db.insert(schema.auditLogs).values({
    organizationId: params.organizationId,
    actorName: params.actorName,
    actorType: "human",
    action: params.action,
    resource: params.resource,
    outcome: params.outcome,
    metadata: params.metadata ?? null,
  });
  invalidateAdminDashboardCache();
}

let inflightSnapshot: Promise<AdminDashboardSnapshot> | null = null;
let lastSnapshot: { data: AdminDashboardSnapshot; expiresAt: number } | null = null;

export function invalidateAdminDashboardCache() {
  lastSnapshot = null;
}

export async function getAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  if (lastSnapshot && performance.now() < lastSnapshot.expiresAt) {
    return lastSnapshot.data;
  }
  if (inflightSnapshot) {
    return inflightSnapshot;
  }

  inflightSnapshot = fetchAdminDashboardSnapshot().finally(() => {
    inflightSnapshot = null;
  });

  const data = await inflightSnapshot;
  lastSnapshot = { data, expiresAt: performance.now() + 5000 };
  return data;
}

async function fetchAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  const db = getDb();
  const organizationId = await getPrimaryOrganizationId();

  // Serialized intentionally to match `max: 1` pooler in src/db/index.ts
  const employeeRows = await db
    .select()
    .from(schema.workers)
    .where(eq(schema.workers.organizationId, organizationId))
    .orderBy(asc(schema.workers.name));
  const runRows = await db
    .select()
    .from(schema.payrollRuns)
    .where(eq(schema.payrollRuns.organizationId, organizationId))
    .orderBy(desc(schema.payrollRuns.payDate));
  const ledgerRows = await db
    .select()
    .from(schema.ledgerEntries)
    .where(eq(schema.ledgerEntries.organizationId, organizationId))
    .orderBy(asc(schema.ledgerEntries.accountCode));
  const approvalRows = await db
    .select()
    .from(schema.agentApprovals)
    .where(eq(schema.agentApprovals.organizationId, organizationId))
    .orderBy(desc(schema.agentApprovals.createdAt));
  const reqRows = await db
    .select()
    .from(schema.jobRequisitions)
    .where(eq(schema.jobRequisitions.organizationId, organizationId))
    .orderBy(desc(schema.jobRequisitions.createdAt));
  const candidateRows = await db
    .select()
    .from(schema.candidates)
    .where(eq(schema.candidates.organizationId, organizationId))
    .orderBy(desc(schema.candidates.appliedAt));
  const clientRows = await db
    .select()
    .from(schema.clients)
    .where(eq(schema.clients.organizationId, organizationId))
    .orderBy(desc(schema.clients.monthlyRetainerCents));
  const leaveRows = await db
    .select()
    .from(schema.leaveRequests)
    .where(eq(schema.leaveRequests.organizationId, organizationId))
    .orderBy(desc(schema.leaveRequests.createdAt));
  const deadlineRows = await db
    .select()
    .from(schema.statutoryDeadlines)
    .where(eq(schema.statutoryDeadlines.organizationId, organizationId))
    .orderBy(asc(schema.statutoryDeadlines.dueDate));
  const auditRows = await db
    .select()
    .from(schema.auditLogs)
    .where(eq(schema.auditLogs.organizationId, organizationId))
    .orderBy(desc(schema.auditLogs.createdAt))
    .limit(100);
  const investmentRows = await db
    .select()
    .from(schema.companyInvestments)
    .where(eq(schema.companyInvestments.organizationId, organizationId))
    .orderBy(desc(schema.companyInvestments.investedDate));
  const assetRows = await db
    .select()
    .from(schema.companyAssets)
    .where(eq(schema.companyAssets.organizationId, organizationId))
    .orderBy(desc(schema.companyAssets.purchaseDate));
  const financeRows = await db
    .select()
    .from(schema.financeEntries)
    .where(eq(schema.financeEntries.organizationId, organizationId))
    .orderBy(desc(schema.financeEntries.entryDate));

  const humanRows = employeeRows.filter((w) => w.type === "human");
  const employeeNameById = new Map(humanRows.map((w) => [w.id, w]));

  const clientNameById = new Map(clientRows.map((c) => [c.id, c.name]));

  const assignedCountByClientId = new Map<string, number>();
  for (const w of humanRows) {
    if (w.clientId) {
      assignedCountByClientId.set(
        w.clientId,
        (assignedCountByClientId.get(w.clientId) ?? 0) + 1
      );
    }
  }

  const candidateCountByReqId = new Map<string, number>();
  for (const c of candidateRows) {
    if (c.requisitionId) {
      candidateCountByReqId.set(
        c.requisitionId,
        (candidateCountByReqId.get(c.requisitionId) ?? 0) + 1
      );
    }
  }

  const employees: WorkerSummary[] = humanRows.map((w) => ({
    id: w.id,
    name: w.name,
    email: w.email ?? null,
    phone: w.phone ?? null,
    role: w.role,
    department: w.department,
    type: "human",
    status: w.status,
    clientId: w.clientId ?? null,
    clientName: w.clientId ? (clientNameById.get(w.clientId) ?? null) : null,
    compensationCents: w.compensationCents,
    usageCostCents: 0,
    currency: "INR",
    autonomyLevel: w.autonomyLevel,
    lastRunAt: w.createdAt.toISOString(),
  }));

  const payrollRuns: PayrollRunSummary[] = runRows.map((r) => ({
    id: r.id,
    periodLabel: r.periodLabel,
    payDate: r.payDate.toISOString(),
    status: r.status,
    workerCount: employees.length,
    grossTotalCents: r.grossTotalCents,
    taxTotalCents: r.taxTotalCents,
    netTotalCents: r.netTotalCents,
    preparedByAgent: "Payroll Ops",
  }));

  const latestRun = payrollRuns[0];
  const latestRunId = latestRun?.id ?? "";
  const activeLedgerRows = latestRunId
    ? ledgerRows.filter((l) => l.payrollRunId === latestRunId)
    : ledgerRows;

  const ledgerEntries: LedgerEntryView[] = activeLedgerRows.map((entry) => ({
    id: entry.id,
    runId: entry.payrollRunId ?? "",
    accountCode: entry.accountCode,
    accountName: entry.accountName,
    entryType: entry.entryType,
    amountCents: entry.amountCents,
    memo: entry.memo,
    createdAt: entry.createdAt.toISOString(),
  }));

  const debitTotalCents = ledgerEntries
    .filter((entry) => entry.entryType === "debit")
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  const creditTotalCents = ledgerEntries
    .filter((entry) => entry.entryType === "credit")
    .reduce((sum, entry) => sum + entry.amountCents, 0);

  const approvals: AdminApprovalItem[] = approvalRows.map((a) => {
    const submitter = employeeNameById.get(a.agentId);
    return {
      id: a.id,
      submittedBy: submitter?.name ?? "Payroll Ops",
      department: submitter?.department ?? "Finance",
      action: a.action,
      summary: a.summary,
      amountCents: a.amountCents,
      riskLevel: a.riskLevel,
      status: a.status,
      payrollRunId: a.payrollRunId ?? null,
      createdAt: a.createdAt.toISOString(),
    };
  });

  const requisitions: JobRequisition[] = reqRows.map((r) => ({
    id: r.id,
    title: r.title,
    department: r.department,
    location: r.location,
    type: r.employmentType === "Contract" ? "Contract" : "Full-Time",
    priority: r.priority,
    openings: r.openings,
    applicants: Math.max(r.applicants, candidateCountByReqId.get(r.id) ?? 0),
    hiringManager: r.hiringManager,
    status: r.status,
  }));

  const candidates: CandidateRecord[] = candidateRows.map((c) => ({
    id: c.id,
    requisitionId: c.requisitionId ?? null,
    name: c.name,
    roleTitle: c.roleTitle,
    department: c.department,
    experienceYears: c.experienceYears,
    expectedCtcAnnualCents: c.expectedCtcAnnualCents,
    stage: c.stage,
    source: c.source,
    appliedAt: c.appliedAt.toISOString(),
  }));

  const clients: ClientAccount[] = clientRows.map((c) => ({
    id: c.id,
    name: c.name,
    industry: c.industry,
    contactName: c.contactName,
    contactEmail: c.contactEmail,
    contactPhone: c.contactPhone ?? null,
    employeeCount: c.employeeCount,
    assignedEmployeesCount: assignedCountByClientId.get(c.id) ?? 0,
    monthlyRetainerCents: c.monthlyRetainerCents,
    nextCycleDate: c.nextCycleDate.toISOString(),
    slaHealth: c.slaHealth,
    status: c.status,
  }));

  const leaveRequests: LeaveRequestRecord[] = leaveRows.map((l) => ({
    id: l.id,
    workerName: l.workerName,
    department: l.department,
    leaveType: l.leaveType,
    dateRange: l.dateRange,
    days: l.days,
    reason: l.reason,
    status: l.status,
  }));

  const statutoryDeadlines: StatutoryDeadline[] = deadlineRows.map((d) => ({
    id: d.id,
    title: d.title,
    code: d.code,
    dueDate: d.dueDate.toISOString(),
    owner: d.owner,
    status: d.status,
  }));

  const auditLogs: AuditLogView[] = auditRows.map((log) => ({
    id: log.id,
    actorName: log.actorName,
    actorType: log.actorType === "system" ? "system" : "human",
    action: log.action,
    resource: log.resource,
    outcome:
      log.outcome === "blocked" || log.outcome === "flagged"
        ? log.outcome
        : "success",
    timestamp: log.createdAt.toISOString(),
  }));

  const openPositionsCount = requisitions
    .filter((r) => r.status !== "filled")
    .reduce((sum, r) => sum + r.openings, 0);

  const activeClients = clients.filter(
    (c) => c.status !== "paused" && c.status !== "deactive"
  );
  const monthlyClientRetainerCents = activeClients.reduce(
    (sum, c) => sum + c.monthlyRetainerCents,
    0
  );
  const managedEmployeesCount = activeClients.reduce(
    (sum, c) => sum + c.employeeCount,
    0
  );
  const directEmployeesCount = employees.filter((e) => !e.clientId).length;
  const assignedEmployeesCount = employees.length - directEmployeesCount;
  const pendingPayrollApprovalsCount = approvals.filter(
    (a) => a.status === "pending"
  ).length;
  const pendingLeavesCount = leaveRequests.filter(
    (l) => l.status === "pending"
  ).length;

  const investments: InvestmentRecord[] = investmentRows.map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    investorName: row.investorName,
    amountCents: row.amountCents,
    investedDate: row.investedDate.toISOString(),
    notes: row.notes ?? null,
  }));

  const assets: AssetRecord[] = assetRows.map((row) => ({
    id: row.id,
    name: row.name,
    assetClass: row.assetClass,
    category: row.category,
    serialOrTag: row.serialOrTag ?? null,
    location: row.location ?? null,
    assignedTo: row.assignedTo ?? null,
    purchaseDate: row.purchaseDate.toISOString(),
    purchaseValueCents: row.purchaseValueCents,
    currentValueCents: row.currentValueCents,
    status: row.status,
    notes: row.notes ?? null,
  }));

  const financeEntries: FinanceEntryRecord[] = financeRows.map((row) => ({
    id: row.id,
    scope: row.scope,
    entryType: row.entryType,
    partyName: row.partyName,
    clientId: row.clientId ?? null,
    clientName: row.clientId ? (clientNameById.get(row.clientId) ?? null) : null,
    amountCents: row.amountCents,
    entryDate: row.entryDate.toISOString(),
    description: row.description ?? null,
    status: row.status,
  }));

  const payrollOnlyEmployees = employees.filter((e) => Boolean(e.clientId));
  const phoenixOnlyEmployees = employees.filter((e) => !e.clientId);

  const ownerSummary = computeOwnerFinancialSummary({
    employees,
    clients,
    investments,
    assets,
    financeEntries,
  });

  return {
    organizationId,
    periodLabel: latestRun?.periodLabel ?? "Current Cycle",
    employees,
    approvals,
    payrollRuns,
    ledgerEntries,
    auditLogs,
    requisitions,
    candidates,
    clients,
    leaveRequests,
    statutoryDeadlines,
    departments: buildDepartmentSummaries(employees),
    investments,
    assets,
    financeEntries,
    ownerSummary,
    salaryRanges: {
      all: computeSalaryRangeBuckets(employees),
      payroll: computeSalaryRangeBuckets(payrollOnlyEmployees),
      phoenix: computeSalaryRangeBuckets(phoenixOnlyEmployees),
    },
    summary: {
      currentGrossCents: latestRun?.grossTotalCents ?? 0,
      currentTaxAndDeductionsCents: latestRun?.taxTotalCents ?? 0,
      currentNetCents: latestRun?.netTotalCents ?? 0,
      debitTotalCents,
      creditTotalCents,
      ledgerBalanced: debitTotalCents === creditTotalCents,
      totalEmployees: employees.length,
      directEmployeesCount,
      assignedEmployeesCount,
      pendingPayrollApprovalsCount,
      pendingLeavesCount,
      pendingApprovalsCount: pendingPayrollApprovalsCount + pendingLeavesCount,
      openPositionsCount,
      activeClientsCount: activeClients.length,
      monthlyClientRetainerCents,
      managedEmployeesCount,
    },
  };
}
