import type {
  AnnualCtcBreakdown,
  EmployeeDocumentItem,
  EmployeeProfileRecord,
  EpfLedgerRow,
  FamilyMember,
  Form16Summary,
  FullAndFinalSettlement,
  InsurancePolicy,
  LifecycleMilestone,
  NomineeAllocation,
  OnboardingChecklistItem,
} from "@/types/domain";
import {
  EMPLOYEE_ANNUAL_CTC,
  EMPLOYEE_ASSETS,
  EMPLOYEE_DOCUMENTS,
  EMPLOYEE_EPF_REMITTANCE_SUMMARY,
  EMPLOYEE_FAMILY_MEMBERS,
  EMPLOYEE_FNF_PREVIEW,
  EMPLOYEE_FORM_16,
  EMPLOYEE_HIKE_HISTORY,
  EMPLOYEE_INSURANCE_POLICIES,
  EMPLOYEE_LIFECYCLE_MILESTONES,
  EMPLOYEE_NOMINEES,
  EMPLOYEE_ONBOARDING_CHECKLIST,
  EMPLOYEE_PROFILE,
  EMPLOYEE_REWARDS,
  EMPLOYEE_TEAM_TREE,
  EMPLOYEE_TENURE,
  EMPLOYEE_TOTAL_RECEIVED,
  SHARED_EPF_LEDGER,
  type EmployeeAsset,
  type EmployeeRewardItem,
  type SalaryHikeRecord,
  type TeamMemberNode,
} from "./employee-lifecycle";
import {
  EMPLOYEE_PAYSLIPS,
  LATEST_PAID_EMPLOYEE_PAYSLIP,
  type DetailedPayslip,
} from "./mock-data";

export interface PortalSessionIdentity {
  userId: string;
  name: string;
  email: string;
  department: string;
}

export interface EmployeePortalData {
  /** True only when the signed-in employee has an active synced payroll record. */
  hasPayrollData: boolean;
  identity: PortalSessionIdentity;
  profile: EmployeeProfileRecord | null;
  tenureDisplay: string;
  payslips: DetailedPayslip[];
  latestPaidPayslip: DetailedPayslip | null;
  annualCtc: AnnualCtcBreakdown | null;
  sharedEpfLedger: EpfLedgerRow[];
  epfSummary: typeof EMPLOYEE_EPF_REMITTANCE_SUMMARY | null;
  form16: Form16Summary | null;
  insurancePolicies: InsurancePolicy[];
  familyMembers: FamilyMember[];
  nominees: NomineeAllocation[];
  onboardingChecklist: OnboardingChecklistItem[];
  milestones: LifecycleMilestone[];
  fnfPreview: FullAndFinalSettlement | null;
  documents: EmployeeDocumentItem[];
  totalReceived: typeof EMPLOYEE_TOTAL_RECEIVED | null;
  hikeHistory: SalaryHikeRecord[];
  assets: EmployeeAsset[];
  teamTree: TeamMemberNode[];
  rewards: EmployeeRewardItem[];
}

const SEEDED_DEMO_EMPLOYEE_USER_ID = "usr-emp-01";

function buildFreshAccountMilestones(): LifecycleMilestone[] {
  return [
    {
      id: "ms-account",
      title: "Account Created",
      dateLabel: "Completed",
      description: "Portal access active. Ready for HR onboarding.",
      status: "completed",
    },
    {
      id: "ms-join",
      title: "Joining & KYC Onboarding",
      dateLabel: "Pending",
      description: "Submit PAN, Aadhaar, bank account, DOB & emergency contact.",
      status: "active",
    },
    {
      id: "ms-payroll",
      title: "First Payroll Run",
      dateLabel: "Not scheduled",
      description: "Payslips appear here once HR assigns salary & shares a cycle.",
      status: "upcoming",
    },
    {
      id: "ms-tax",
      title: "Form 16, PF & ESI",
      dateLabel: "Pending",
      description: "Populated strictly from issued/shared payslips and 24Q filings.",
      status: "upcoming",
    },
    {
      id: "ms-fnf",
      title: "FnF Settlement & Experience",
      dateLabel: "On Separation",
      description: "Generated only after service completion and exit clearance.",
      status: "upcoming",
    },
  ];
}

/**
 * Resolves Employee Portal data strictly scoped to the authenticated session.
 * Any newly registered or OAuth-provisioned user starts completely from scratch
 * with zero dummy salary, bank, PAN, UAN, family, nominee, or payslip data.
 */
export function getEmployeePortalData(
  identity: PortalSessionIdentity
): EmployeePortalData {
  if (identity.userId !== SEEDED_DEMO_EMPLOYEE_USER_ID) {
    return {
      hasPayrollData: false,
      identity,
      profile: null,
      tenureDisplay: "Not joined yet",
      payslips: [],
      latestPaidPayslip: null,
      annualCtc: null,
      sharedEpfLedger: [],
      epfSummary: null,
      form16: null,
      insurancePolicies: [],
      familyMembers: [],
      nominees: [],
      onboardingChecklist: [
        {
          id: "chk-pan",
          label: "PAN Card & Income Tax Details",
          category: "Identity",
          verifiedDate: "Pending",
          status: "pending",
        },
        {
          id: "chk-aadhaar",
          label: "Aadhaar e-KYC & Address Proof",
          category: "Identity",
          verifiedDate: "Pending",
          status: "pending",
        },
        {
          id: "chk-bank",
          label: "Bank Account & IFSC Verification",
          category: "Banking",
          verifiedDate: "Pending",
          status: "pending",
        },
        {
          id: "chk-epf",
          label: "EPF Form 11 & UAN Linking",
          category: "Statutory",
          verifiedDate: "Pending",
          status: "pending",
        },
        {
          id: "chk-gratuity",
          label: "Gratuity Nomination (Form F)",
          category: "Statutory",
          verifiedDate: "Pending",
          status: "pending",
        },
        {
          id: "chk-gmc",
          label: "Family Members, Blood Group & Insurance",
          category: "Policy",
          verifiedDate: "Pending",
          status: "pending",
        },
      ],
      milestones: buildFreshAccountMilestones(),
      fnfPreview: null,
      documents: [],
      totalReceived: null,
      hikeHistory: [],
      assets: [],
      teamTree: [],
      rewards: [],
    };
  }

  return {
    hasPayrollData: true,
    identity,
    profile: EMPLOYEE_PROFILE,
    tenureDisplay: EMPLOYEE_TENURE.display,
    payslips: EMPLOYEE_PAYSLIPS,
    latestPaidPayslip: LATEST_PAID_EMPLOYEE_PAYSLIP,
    annualCtc: EMPLOYEE_ANNUAL_CTC,
    sharedEpfLedger: SHARED_EPF_LEDGER,
    epfSummary: EMPLOYEE_EPF_REMITTANCE_SUMMARY,
    form16: EMPLOYEE_FORM_16,
    insurancePolicies: EMPLOYEE_INSURANCE_POLICIES,
    familyMembers: EMPLOYEE_FAMILY_MEMBERS,
    nominees: EMPLOYEE_NOMINEES,
    onboardingChecklist: EMPLOYEE_ONBOARDING_CHECKLIST,
    milestones: EMPLOYEE_LIFECYCLE_MILESTONES,
    fnfPreview: EMPLOYEE_FNF_PREVIEW,
    documents: EMPLOYEE_DOCUMENTS,
    totalReceived: EMPLOYEE_TOTAL_RECEIVED,
    hikeHistory: EMPLOYEE_HIKE_HISTORY,
    assets: EMPLOYEE_ASSETS,
    teamTree: EMPLOYEE_TEAM_TREE,
    rewards: EMPLOYEE_REWARDS,
  };
}
