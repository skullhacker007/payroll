export type WorkerType = "agent" | "human";

export type WorkerStatus = "active" | "paused" | "needs_review" | "deactive";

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
  email?: string | null;
  phone?: string | null;
  role: string;
  department: string;
  type: WorkerType;
  status: WorkerStatus;
  /** Nullable FK: null = Direct (our own employee), string = assigned client ID */
  clientId?: string | null;
  clientName?: string | null;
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

export type BloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export type TaxRegime = "new" | "old";

export type LifecycleStageStatus = "completed" | "active" | "upcoming";

export interface EmployeeProfileRecord {
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  designation: string;
  department: string;
  managerName: string;
  managerRole: string;
  workLocation: string;
  employmentType: "Full-Time Permanent" | "Fixed-Term Contract" | "Probation";
  dateOfJoining: string; // ISO YYYY-MM-DD
  confirmationDate: string; // ISO YYYY-MM-DD
  bloodGroup: BloodGroup;
  dateOfBirth: string; // ISO YYYY-MM-DD
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  panMask: string;
  aadhaarMask: string;
  uanMask: string;
  pfMemberId: string;
  esiIpNumber: string | null;
  esiApplicable: boolean;
  taxRegime: TaxRegime;
  bankName: string;
  bankAccountMask: string;
  bankIfsc: string;
  bankVerified: boolean;
  noticePeriodDays: number;
  earnedLeaveBalanceDays: number;
  sickLeaveBalanceDays: number;
  casualLeaveBalanceDays: number;
}

export interface FamilyMember {
  id: string;
  name: string;
  relationship: "Spouse" | "Child" | "Father" | "Mother" | "Sibling";
  dateOfBirth: string;
  bloodGroup: BloodGroup;
  isDependent: boolean;
  coveredUnderHealthInsurance: boolean;
  aadhaarMask: string;
}

export interface NomineeAllocation {
  id: string;
  scheme: "EPF & EPS" | "Gratuity" | "Group Term Life" | "Group Health";
  nomineeName: string;
  relationship: "Spouse" | "Child" | "Father" | "Mother";
  sharePercent: number;
  dateOfBirth: string;
  isMinor: boolean;
  guardianName: string | null;
  kycStatus: "verified" | "pending";
}

export interface InsurancePolicy {
  id: string;
  type: "Group Health (GMC)" | "Group Term Life (GTL)" | "Personal Accident (GPA)";
  insurer: string;
  policyNumber: string;
  tpaName: string | null;
  ecardId: string;
  sumInsuredCents: number;
  employeePremiumCents: number;
  employerPremiumCents: number;
  validFrom: string;
  validTo: string;
  coveredMemberCount: number;
  status: "active" | "renewal_due";
}

export interface EpfLedgerRow {
  period: string;
  payDate: string;
  basicWageCents: number;
  employeeEpfCents: number; // 12%
  employerEpfCents: number; // 3.67%
  employerEpsCents: number; // 8.33% (capped at ₹1,250 on ₹15k wage ceiling)
  totalDepositCents: number;
  status: "credited" | "pending_approval";
}

export type EpfCalculationMode = "full_basic" | "statutory_cap" | "custom";

export interface MonthlyTdsEntry {
  month: string;
  amountCents: number;
  projected: boolean;
}

export interface Form16QuarterlyTds {
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  periodRange: string;
  receiptNumber: string | null;
  grossPaidCents: number;
  tdsDeductedCents: number;
  status: "filed" | "in_progress" | "upcoming";
}

export interface Form16Summary {
  financialYear: string;
  assessmentYear: string;
  employerName: string;
  employerTanMask: string;
  employeeNumber: string;
  employeeDesignation: string;
  employeePanMask: string;
  regime: TaxRegime;
  form16Enclosed: boolean;
  form12baEnclosed: boolean;
  perquisitesForm12baCents: number;
  monthsElapsed: number;
  monthsRemaining: number;
  annualGrossCents: number;
  standardDeductionCents: number;
  exemptionsSection10Cents: number;
  taxableIncomeCents: number;
  annualTaxProjectedCents: number;
  slabTaxCents: number;
  rebate87ACents: number;
  cessCents: number;
  tdsPreviousEmployerCents: number;
  tdsDeductedYtdCents: number;
  taxRemainingToDeductCents: number;
  remainingMonthlyTdsCents: number;
  monthlyTdsSchedule: MonthlyTdsEntry[];
  quarters: Form16QuarterlyTds[];
  status: "provisional" | "final_issued";
}

export interface OnboardingChecklistItem {
  id: string;
  label: string;
  category: "Identity" | "Statutory" | "Banking" | "Policy";
  verifiedDate: string;
  status: "verified" | "pending";
}

export interface LifecycleMilestone {
  id: string;
  title: string;
  dateLabel: string;
  description: string;
  status: LifecycleStageStatus;
}

export interface EmployeeDocumentItem {
  id: string;
  title: string;
  category: "Joining" | "Payroll" | "Tax" | "Insurance" | "Exit";
  referenceNo: string;
  issuedDate: string;
  status: "available" | "provisional" | "on_exit";
}

export interface FullAndFinalSettlement {
  hypotheticalExitDate: string;
  tenureYears: number;
  tenureMonths: number;
  tenureDisplay: string;
  gratuityEligible: boolean;
  gratuityFormulaNote: string;
  earnings: {
    proratedSalaryCents: number;
    leaveEncashmentCents: number;
    gratuityCents: number;
    bonusAccruedCents: number;
    totalEarningsCents: number;
  };
  recoveries: {
    noticeShortfallCents: number;
    epfCents: number;
    professionalTaxCents: number;
    tdsCents: number;
    totalRecoveriesCents: number;
  };
  netPayableCents: number;
  leaveEncashmentDays: number;
  noticeShortfallDays: number;
}

export interface AnnualCtcBreakdown {
  annualGrossCents: number;
  employerEpfAnnualCents: number;
  employerEpsAnnualCents: number;
  gratuityProvisionAnnualCents: number;
  insurancePremiumAnnualCents: number;
  totalCtcCents: number;
}

export type AdminTabId =
  | "overview"
  | "inflow"
  | "outflow"
  | "payroll"
  | "clients"
  | "company"
  | "assets"
  | "employees"
  | "hr_access";

export type HrTabId =
  | "overview"
  | "assets"
  | "employees"
  | "payroll"
  | "tax"
  | "benefits"
  | "leaves"
  | "lifecycle"
  | "profile";

export type InvestmentCategory =
  | "equity"
  | "working_capital"
  | "infrastructure"
  | "equipment"
  | "operations"
  | "other";

export type AssetClass = "computer" | "movable" | "immovable";
export type AssetStatus = "active" | "in_repair" | "retired";

export type FinanceScope = "payroll" | "company";
export type FinanceEntryType =
  | "received"
  | "paid"
  | "pending_receivable"
  | "pending_payable";
export type FinanceEntryStatus = "open" | "settled";

export interface InvestmentRecord {
  id: string;
  title: string;
  category: InvestmentCategory;
  investorName: string;
  amountCents: number;
  investedDate: string;
  notes: string | null;
}

export interface AssetRecord {
  id: string;
  name: string;
  assetClass: AssetClass;
  category: string;
  serialOrTag: string | null;
  location: string | null;
  assignedTo: string | null;
  purchaseDate: string;
  purchaseValueCents: number;
  currentValueCents: number;
  status: AssetStatus;
  notes: string | null;
}

export interface FinanceEntryRecord {
  id: string;
  scope: FinanceScope;
  entryType: FinanceEntryType;
  partyName: string;
  clientId: string | null;
  clientName: string | null;
  amountCents: number;
  entryDate: string;
  description: string | null;
  status: FinanceEntryStatus;
}

export interface SalaryRangeBucket {
  id: "0-25k" | "25k-50k" | "50k-1l" | "1l-1.5l" | "gt-1.5l";
  label: string;
  count: number;
  sharePct: number;
  totalMonthlyCents: number;
}

export interface OwnerFinancialSummary {
  payrollReceivedCents: number;
  payrollPaidCents: number;
  payrollPendingFromClientCents: number;
  payrollPendingToCandidateCents: number;
  payrollRevenueCents: number;
  payrollNetMarginCents: number;
  clientCount: number;
  payrollEmployeesCount: number;
  phoenixEmployeesCount: number;
  payrollMonthlySalaryCents: number;
  phoenixMonthlySalaryCents: number;
  totalMonthlySalaryCents: number;
  capitalInvestmentCents: number;
  assetPurchaseTotalCents: number;
  totalInvestmentCents: number;
  companyReceivedCents: number;
  companyPaidCents: number;
  companyPendingReceivableCents: number;
  companyHoldPayableCents: number;
  currentAccountBalanceCents: number;
  companyExpenditureCents: number;
  totalExpenditureCents: number;
  companyRevenueCents: number;
  companyTotalProfitCents: number;
  computersCount: number;
  computersValueCents: number;
  movableAssetsCount: number;
  movableAssetsValueCents: number;
  immovableAssetsCount: number;
  immovableAssetsValueCents: number;
  totalAssetsCount: number;
  totalAssetsValueCents: number;
}

export type RecruitmentStage =
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "hired";

export interface JobRequisition {
  id: string;
  title: string;
  department: string;
  location: string;
  type: "Full-Time" | "Contract";
  priority: "high" | "medium" | "low";
  openings: number;
  applicants: number;
  hiringManager: string;
  status: "open" | "closing_soon" | "filled";
}

export interface CandidateRecord {
  id: string;
  requisitionId?: string | null;
  name: string;
  roleTitle: string;
  department: string;
  experienceYears: number;
  expectedCtcAnnualCents: number;
  stage: RecruitmentStage;
  source: "Referral" | "LinkedIn" | "Direct" | "Agency";
  appliedAt: string;
}

export interface ClientAccount {
  id: string;
  name: string;
  industry: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string | null;
  employeeCount: number;
  /** Actual count of active/assigned employees linked via workers.clientId */
  assignedEmployeesCount?: number;
  monthlyRetainerCents: number;
  nextCycleDate: string;
  slaHealth: "healthy" | "watch" | "at_risk";
  status: "active" | "onboarding" | "paused" | "deactive";
}

export interface LeaveRequestRecord {
  id: string;
  workerName: string;
  department: string;
  leaveType: "Earned Leave" | "Sick Leave" | "Casual Leave";
  dateRange: string;
  days: number;
  reason: string;
  status: "pending" | "approved" | "declined";
}

export interface StatutoryDeadline {
  id: string;
  title: string;
  code: string;
  dueDate: string;
  owner: string;
  status: "ready" | "due_soon" | "filed";
}

export interface DepartmentSummary {
  department: string;
  headcount: number;
  monthlyCostCents: number;
}
