import type {
  AnnualCtcBreakdown,
  EmployeeDocumentItem,
  EmployeeProfileRecord,
  EpfCalculationMode,
  EpfLedgerRow,
  FamilyMember,
  Form16Summary,
  FullAndFinalSettlement,
  InsurancePolicy,
  LifecycleMilestone,
  MonthlyTdsEntry,
  NomineeAllocation,
  OnboardingChecklistItem,
} from "@/types/domain";
import {
  CURRENT_PERIOD_LABEL,
  EMPLOYEE_BANK_INFO,
  EMPLOYEE_PAYSLIPS,
  FEATURED_EMPLOYEE,
  LATEST_PAID_EMPLOYEE_PAYSLIP,
} from "./mock-data";

/**
 * Pure, synchronized employee lifecycle module for VETANAM (India Payroll).
 * Every figure (Form 16, EPF, ESI, TDS, CTC, Insurance, Nominees, FnF,
 * and Experience) is derived strictly from the single source of truth in
 * mock-data.ts using integer paise arithmetic.
 */

export const ESI_MONTHLY_WAGE_CEILING_CENTS = 2_100_000; // ₹21,000.00/mo
export const EPS_MONTHLY_WAGE_CAP_CENTS = 1_500_000; // ₹15,000.00/mo
export const EPF_STATUTORY_CAP_MONTHLY_CENTS = 180_000; // ₹1,800.00/mo (12% of ₹15,000)
export const EPF_ADMIN_EDLI_MONTHLY_CENTS = 15_000; // ₹150.00/mo (0.5% admin + 0.5% EDLI on ₹15,000)
export const EPS_MONTHLY_MAX_CENTS = 125_000; // ₹1,250.00/mo (8.33% of ₹15,000)
export const DEFAULT_GMC_SUM_INSURED_CENTS = 50_000_000; // ₹5,00,000.00 (5L base cover)
export const DEFAULT_GMC_MONTHLY_EMPLOYER_PREMIUM_CENTS = 50_000; // ₹500.00/mo (₹6,000/yr)
export const STANDARD_DEDUCTION_NEW_REGIME_CENTS = 7_500_000; // ₹75,000/yr FY 2026-27
export const STANDARD_DEDUCTION_OLD_REGIME_CENTS = 5_000_000; // ₹50,000/yr
export const SECTION_87A_MAX_INCOME_CENTS = 120_000_000; // ₹12,00,000 net taxable
export const SECTION_87A_MAX_REBATE_CENTS = 6_000_000; // ₹60,000 rebate

export const INDIA_ITR_TIMELINE_FY2627 = [
  { date: "Apr 1, 2026 – Mar 31, 2027", label: "Financial Year (FY 2026-27)", status: "Active" },
  { date: "May 31, 2027", label: "Employer Q4 Form 24Q Filing", status: "Estimate" },
  { date: "Jun 15, 2027", label: "Form 16 Issuance Deadline", status: "Estimate" },
  { date: "Apr 1 – Jul 31, 2027", label: "ITR Filing Window (Non-Audit Salaried)", status: "Estimate" },
  { date: "Dec 31, 2027", label: "Belated ITR Last Date (Sec 234F)", status: "Estimate" },
] as const;

export const INDIA_NEW_REGIME_SLABS_FY2627 = [
  { range: "Up to ₹4,00,000", rate: "0%" },
  { range: "₹4,00,001 – ₹8,00,000", rate: "5%" },
  { range: "₹8,00,001 – ₹12,00,000", rate: "10%" },
  { range: "₹12,00,001 – ₹16,00,000", rate: "15%" },
  { range: "₹16,00,001 – ₹20,00,000", rate: "20%" },
  { range: "₹20,00,001 – ₹24,00,000", rate: "25%" },
  { range: "Above ₹24,00,000", rate: "30%" },
] as const;

/**
 * Computes annual India Income Tax under New Regime (FY 2026-27 / AY 2027-28)
 * with ₹75,000 Standard Deduction, Section 87A rebate (up to ₹12L taxable),
 * and 4% Health & Education Cess. All amounts in integer paise.
 */
export function calculateNewRegimeTaxFy2627(annualGrossCents: number): {
  standardDeductionCents: number;
  taxableIncomeCents: number;
  slabTaxCents: number;
  rebate87ACents: number;
  marginalReliefCents: number;
  cessCents: number;
  totalTaxCents: number;
} {
  const safeGross = Math.max(0, annualGrossCents);
  const taxableIncomeCents = Math.max(
    0,
    safeGross - STANDARD_DEDUCTION_NEW_REGIME_CENTS
  );

  const brackets = [
    { limit: 40_000_000, rate: 0 },
    { limit: 80_000_000, rate: 0.05 },
    { limit: 120_000_000, rate: 0.1 },
    { limit: 160_000_000, rate: 0.15 },
    { limit: 200_000_000, rate: 0.2 },
    { limit: 240_000_000, rate: 0.25 },
    { limit: Number.POSITIVE_INFINITY, rate: 0.3 },
  ];

  let prevLimit = 0;
  let slabTaxCents = 0;
  for (const bracket of brackets) {
    if (taxableIncomeCents <= prevLimit) break;
    const taxableInBand = Math.min(taxableIncomeCents, bracket.limit) - prevLimit;
    slabTaxCents += Math.round(taxableInBand * bracket.rate);
    prevLimit = bracket.limit;
  }

  const rebate87ACents =
    taxableIncomeCents <= SECTION_87A_MAX_INCOME_CENTS
      ? Math.min(slabTaxCents, SECTION_87A_MAX_REBATE_CENTS)
      : 0;
  let taxAfterRebate = Math.max(0, slabTaxCents - rebate87ACents);
  // Section 87A marginal relief: tax cannot exceed income above ₹12,00,000
  if (taxableIncomeCents > SECTION_87A_MAX_INCOME_CENTS) {
    const excessIncome = taxableIncomeCents - SECTION_87A_MAX_INCOME_CENTS;
    if (taxAfterRebate > excessIncome) {
      taxAfterRebate = excessIncome;
    }
  }
  const marginalReliefCents =
    taxableIncomeCents > SECTION_87A_MAX_INCOME_CENTS
      ? Math.max(0, slabTaxCents - taxAfterRebate)
      : 0;
  const cessCents = Math.round(taxAfterRebate * 0.04);

  return {
    standardDeductionCents: STANDARD_DEDUCTION_NEW_REGIME_CENTS,
    taxableIncomeCents,
    slabTaxCents,
    rebate87ACents,
    marginalReliefCents,
    cessCents,
    totalTaxCents: taxAfterRebate + cessCents,
  };
}

export interface EngagementTypeRule {
  id: string;
  label: string;
  taxForm: string;
  epf: string;
  esi: string;
  gratuity: string;
  exitDocument: string;
}

export const EMPLOYMENT_ENGAGEMENT_RULES: EngagementTypeRule[] = [
  {
    id: "permanent",
    label: "Permanent (Full-Time)",
    taxForm: "Form 16 (Sec 192)",
    epf: "Applicable",
    esi: "If ≤ ₹21k/mo",
    gratuity: "After 5 yrs",
    exitDocument: "Relieving & Experience",
  },
  {
    id: "contract_to_hire",
    label: "Contract-to-Hire",
    taxForm: "Form 16A / Vendor 16",
    epf: "Per contract",
    esi: "Per contract",
    gratuity: "On conversion",
    exitDocument: "Contract Completion",
  },
  {
    id: "internship",
    label: "Internship",
    taxForm: "Stipend (if taxable)",
    epf: "Not Applicable",
    esi: "Not Applicable",
    gratuity: "Not Applicable",
    exitDocument: "Internship Certificate",
  },
  {
    id: "third_party",
    label: "Third-Party Payroll",
    taxForm: "Vendor Form 16",
    epf: "Via Vendor",
    esi: "Via Vendor",
    gratuity: "Via Vendor",
    exitDocument: "Vendor Relieving",
  },
  {
    id: "consultant",
    label: "Consultant / Freelancer",
    taxForm: "Form 16A (Sec 194J)",
    epf: "Not Applicable",
    esi: "Not Applicable",
    gratuity: "Not Applicable",
    exitDocument: "Engagement Closure",
  },
];

const CURRENT_REF_DATE = "2027-01-01";

export function calculateTenure(
  joiningIsoDate: string,
  referenceIsoDate: string = CURRENT_REF_DATE
): { years: number; months: number; days: number; display: string } {
  const start = new Date(`${joiningIsoDate}T00:00:00Z`);
  const end = new Date(`${referenceIsoDate}T00:00:00Z`);

  let years = end.getUTCFullYear() - start.getUTCFullYear();
  let months = end.getUTCMonth() - start.getUTCMonth();
  let days = end.getUTCDate() - start.getUTCDate();

  if (days < 0) {
    months -= 1;
    const prevMonthEnd = new Date(
      Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 0)
    );
    days += prevMonthEnd.getUTCDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  years = Math.max(0, years);
  months = Math.max(0, months);
  days = Math.max(0, days);

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} yr${years === 1 ? "" : "s"}`);
  if (months > 0) parts.push(`${months} mo${months === 1 ? "" : "s"}`);
  if (parts.length === 0) parts.push(`${days} day${days === 1 ? "" : "s"}`);

  return { years, months, days, display: parts.join(" ") };
}

export interface EpfBreakdownOptions {
  /**
   * "full_basic": 12% of actual Basic (e.g. ₹6,604 on ₹55,031)
   * "statutory_cap": capped at ₹15,000 wage ceiling (₹1,800 employee EPF)
   * "custom": fixed employer-configured monthly PF amount (e.g. ₹2,360)
   */
  mode?: EpfCalculationMode;
  customAmountCents?: number;
  /** Adds 1% (0.5% EPF admin + 0.5% EDLI = ₹150 on ₹15k cap) to employer PF total */
  includeAdminEdli?: boolean;
}

export function calculateEpfBreakdown(
  basicWageCents: number,
  options: EpfBreakdownOptions = {}
): {
  mode: EpfCalculationMode;
  employeeEpfCents: number;
  employerEpsCents: number;
  employerEpfCents: number;
  employerAdminEdliCents: number;
  totalEmployerCents: number;
  totalEmployerWithAdminCents: number;
  totalDepositCents: number;
} {
  const safeBasic = Math.max(0, basicWageCents);
  const mode: EpfCalculationMode = options.mode ?? "full_basic";

  let employeeEpfCents: number;
  if (mode === "statutory_cap") {
    employeeEpfCents = Math.min(
      Math.round(safeBasic * 0.12),
      EPF_STATUTORY_CAP_MONTHLY_CENTS
    );
  } else if (mode === "custom") {
    employeeEpfCents = Math.max(0, Math.round(options.customAmountCents ?? 0));
  } else {
    employeeEpfCents = Math.round(safeBasic * 0.12);
  }

  const epsBase = Math.min(safeBasic, EPS_MONTHLY_WAGE_CAP_CENTS);
  const totalEmployerCents = employeeEpfCents;
  const employerEpsCents = Math.min(
    totalEmployerCents,
    Math.round((epsBase * 833) / 10_000)
  );
  // Total employer share matches employee share (split into 8.33% EPS capped + remainder to EPF)
  const employerEpfCents = totalEmployerCents - employerEpsCents;
  const employerAdminEdliCents =
    options.includeAdminEdli && employeeEpfCents > 0
      ? Math.round(epsBase * 0.01)
      : 0;

  return {
    mode,
    employeeEpfCents,
    employerEpsCents,
    employerEpfCents,
    employerAdminEdliCents,
    totalEmployerCents,
    totalEmployerWithAdminCents: totalEmployerCents + employerAdminEdliCents,
    totalDepositCents: employeeEpfCents + totalEmployerCents,
  };
}

export interface Form16TaxComputationInput {
  annualGrossCents: number;
  exemptionsSection10Cents?: number;
  perquisitesForm12baCents?: number;
  tdsPreviousEmployerCents?: number;
  tdsDeductedYtdCents?: number;
  monthsRemaining?: number;
}

/**
 * Computes New Regime (FY 2025-26 / FY 2026-27) Form 16 tax figures from
 * annual gross, Section 10 exemptions, Form 12BA perquisites, and previous
 * employer TDS. Section 87A rebate automatically zeroes tax up to ₹12L taxable.
 */
export function computeForm16TaxBreakdown(input: Form16TaxComputationInput) {
  const grossWithPerqs = Math.max(
    0,
    input.annualGrossCents + Math.max(0, input.perquisitesForm12baCents ?? 0)
  );
  const exemptions = Math.max(0, input.exemptionsSection10Cents ?? 0);
  const effectiveGross = Math.max(0, grossWithPerqs - exemptions);
  const tax = calculateNewRegimeTaxFy2627(effectiveGross);
  const tdsPrev = Math.max(0, input.tdsPreviousEmployerCents ?? 0);
  const tdsYtd = Math.max(0, input.tdsDeductedYtdCents ?? 0);
  const taxRemainingToDeductCents = Math.max(
    0,
    tax.totalTaxCents - tdsPrev - tdsYtd
  );
  const monthsRemaining = Math.max(0, input.monthsRemaining ?? 0);
  const remainingMonthlyTdsCents =
    monthsRemaining > 0
      ? Math.round(taxRemainingToDeductCents / monthsRemaining)
      : 0;

  return {
    standardDeductionCents: tax.standardDeductionCents,
    exemptionsSection10Cents: exemptions,
    taxableIncomeCents: tax.taxableIncomeCents,
    slabTaxCents: tax.slabTaxCents,
    rebate87ACents: tax.rebate87ACents,
    cessCents: tax.cessCents,
    annualTaxProjectedCents: tax.totalTaxCents,
    tdsPreviousEmployerCents: tdsPrev,
    tdsDeductedYtdCents: tdsYtd,
    taxRemainingToDeductCents,
    remainingMonthlyTdsCents,
  };
}

export function calculateEsiApplicability(grossMonthlyCents: number): {
  applicable: boolean;
  employeeCents: number;
  employerCents: number;
} {
  const applicable = grossMonthlyCents <= ESI_MONTHLY_WAGE_CEILING_CENTS;
  if (!applicable) {
    return { applicable: false, employeeCents: 0, employerCents: 0 };
  }
  return {
    applicable: true,
    employeeCents: Math.ceil(grossMonthlyCents * 0.0075),
    employerCents: Math.ceil(grossMonthlyCents * 0.0325),
  };
}

export function getNomineeShareTotals(nominees: NomineeAllocation[]) {
  const totals = new Map<NomineeAllocation["scheme"], number>();
  for (const n of nominees) {
    totals.set(n.scheme, (totals.get(n.scheme) ?? 0) + n.sharePercent);
  }
  return totals;
}

const monthlyGross = FEATURED_EMPLOYEE.compensationCents; // ₹1,25,000.00
const monthlyBasic = LATEST_PAID_EMPLOYEE_PAYSLIP.basicCents; // ₹50,000.00
const monthlyEpfSplit = calculateEpfBreakdown(monthlyBasic);
const esiStatus = calculateEsiApplicability(monthlyGross);

export const EMPLOYEE_PROFILE: EmployeeProfileRecord = {
  employeeId: "VTN-EMP-0042",
  fullName: FEATURED_EMPLOYEE.name,
  email: "priya.nair@vetanam.in",
  phone: "+91 ••••• 84219",
  designation: FEATURED_EMPLOYEE.role,
  department: FEATURED_EMPLOYEE.department,
  managerName: "A. Chowdary",
  managerRole: "Founder & Approval Authority",
  workLocation: "Bengaluru, Karnataka",
  employmentType: "Full-Time Permanent",
  dateOfJoining: "2025-09-01",
  confirmationDate: "2026-03-01",
  bloodGroup: "O+",
  dateOfBirth: "1994-08-19",
  emergencyContactName: "Rohan Nair",
  emergencyContactRelation: "Spouse",
  emergencyContactPhone: "+91 ••••• 31904",
  panMask: "ABCDE••••F",
  aadhaarMask: "•••• •••• 7612",
  uanMask: "1014 •••• 9382",
  pfMemberId: "KA/BLR/0094821/000/0000042",
  esiIpNumber: esiStatus.applicable ? "3100048219" : null,
  esiApplicable: esiStatus.applicable,
  taxRegime: "new",
  bankName: EMPLOYEE_BANK_INFO.bankName,
  bankAccountMask: EMPLOYEE_BANK_INFO.fullMask,
  bankIfsc: "HDFC0000412",
  bankVerified: true,
  noticePeriodDays: 60,
  earnedLeaveBalanceDays: 18,
  sickLeaveBalanceDays: 8,
  casualLeaveBalanceDays: 5,
};

export const EMPLOYEE_TENURE = calculateTenure(EMPLOYEE_PROFILE.dateOfJoining);

export const EMPLOYEE_INSURANCE_POLICIES: InsurancePolicy[] = [
  {
    id: "ins-gmc-01",
    type: "Group Health (GMC)",
    insurer: "Star Health Allied Insurance",
    policyNumber: "SH-GMC-2026-88412",
    tpaName: "Medi Assist TPA",
    ecardId: "VTN-MA-0042-G",
    sumInsuredCents: DEFAULT_GMC_SUM_INSURED_CENTS, // ₹5,00,000.00 (5L)
    employeePremiumCents: 0,
    employerPremiumCents: DEFAULT_GMC_MONTHLY_EMPLOYER_PREMIUM_CENTS * 12, // ₹6,000.00/yr (₹500/mo)
    validFrom: "2026-04-01",
    validTo: "2027-03-31",
    coveredMemberCount: 4,
    status: "active",
  },
];

export const EMPLOYEE_FAMILY_MEMBERS: FamilyMember[] = [
  {
    id: "fam-01",
    name: "Rohan Nair",
    relationship: "Spouse",
    dateOfBirth: "1992-03-11",
    bloodGroup: "B+",
    isDependent: true,
    coveredUnderHealthInsurance: true,
    aadhaarMask: "•••• •••• 3108",
  },
  {
    id: "fam-02",
    name: "Anaya Nair",
    relationship: "Child",
    dateOfBirth: "2021-11-04",
    bloodGroup: "O+",
    isDependent: true,
    coveredUnderHealthInsurance: true,
    aadhaarMask: "•••• •••• 5492",
  },
  {
    id: "fam-03",
    name: "Suresh Nair",
    relationship: "Father",
    dateOfBirth: "1964-05-22",
    bloodGroup: "A+",
    isDependent: true,
    coveredUnderHealthInsurance: true,
    aadhaarMask: "•••• •••• 2241",
  },
  {
    id: "fam-04",
    name: "Meera Nair",
    relationship: "Mother",
    dateOfBirth: "1968-09-14",
    bloodGroup: "O+",
    isDependent: true,
    coveredUnderHealthInsurance: true,
    aadhaarMask: "•••• •••• 8876",
  },
];

export const EMPLOYEE_NOMINEES: NomineeAllocation[] = [
  {
    id: "nom-epf-1",
    scheme: "EPF & EPS",
    nomineeName: "Rohan Nair",
    relationship: "Spouse",
    sharePercent: 60,
    dateOfBirth: "1992-03-11",
    isMinor: false,
    guardianName: null,
    kycStatus: "verified",
  },
  {
    id: "nom-epf-2",
    scheme: "EPF & EPS",
    nomineeName: "Anaya Nair",
    relationship: "Child",
    sharePercent: 40,
    dateOfBirth: "2021-11-04",
    isMinor: true,
    guardianName: "Rohan Nair",
    kycStatus: "verified",
  },
  {
    id: "nom-grat-1",
    scheme: "Gratuity",
    nomineeName: "Rohan Nair",
    relationship: "Spouse",
    sharePercent: 100,
    dateOfBirth: "1992-03-11",
    isMinor: false,
    guardianName: null,
    kycStatus: "verified",
  },
  {
    id: "nom-gmc-1",
    scheme: "Group Health",
    nomineeName: "Rohan Nair",
    relationship: "Spouse",
    sharePercent: 100,
    dateOfBirth: "1992-03-11",
    isMinor: false,
    guardianName: null,
    kycStatus: "verified",
  },
];

export const EMPLOYEE_ANNUAL_CTC: AnnualCtcBreakdown = {
  annualGrossCents: monthlyGross * 12, // ₹15,00,000.00
  employerEpfAnnualCents: monthlyEpfSplit.employerEpfCents * 12,
  employerEpsAnnualCents: monthlyEpfSplit.employerEpsCents * 12,
  // Payment of Gratuity Act provision: 4.81% of Basic
  gratuityProvisionAnnualCents: Math.round(monthlyBasic * 12 * 0.0481),
  insurancePremiumAnnualCents: EMPLOYEE_INSURANCE_POLICIES.reduce(
    (sum, p) => sum + p.employerPremiumCents,
    0
  ),
  totalCtcCents:
    monthlyGross * 12 +
    monthlyEpfSplit.totalEmployerCents * 12 +
    Math.round(monthlyBasic * 12 * 0.0481) +
    EMPLOYEE_INSURANCE_POLICIES.reduce(
      (sum, p) => sum + p.employerPremiumCents,
      0
    ),
};

export const EMPLOYEE_EPF_LEDGER: EpfLedgerRow[] = EMPLOYEE_PAYSLIPS.map((ps) => {
  const split = calculateEpfBreakdown(ps.basicCents);
  return {
    period: ps.period,
    payDate: ps.payDate,
    basicWageCents: ps.basicCents,
    employeeEpfCents: split.employeeEpfCents,
    employerEpfCents: split.employerEpfCents,
    employerEpsCents: split.employerEpsCents,
    totalDepositCents: split.totalDepositCents,
    status: ps.status === "paid" ? "credited" : "pending_approval",
  };
});

// Derived strictly from issued/paid (shared) payslips only.
// Unissued cycles, external EPFO passbook balances, interest, prior transfers,
// and bank savings are intentionally excluded.
export const SHARED_EPF_LEDGER: EpfLedgerRow[] = EMPLOYEE_EPF_LEDGER.filter(
  (r) => r.status === "credited"
);

export const EMPLOYEE_EPF_REMITTANCE_SUMMARY = {
  sharedPayslipCount: SHARED_EPF_LEDGER.length,
  employeeSharedEpfCents: SHARED_EPF_LEDGER.reduce(
    (sum, r) => sum + r.employeeEpfCents,
    0
  ),
  latestPayslipEpfCents: LATEST_PAID_EMPLOYEE_PAYSLIP.epfCents,
  latestPayslipPeriod: LATEST_PAID_EMPLOYEE_PAYSLIP.period,
};

// Synchronized Form 16 (FY 2026-27: Apr 2026 – Mar 2027) derived strictly from actual payslips
const FY_2627_SLIP_MAP = new Map(
  EMPLOYEE_PAYSLIPS.filter((p) => p.status === "paid").map((p) => [p.id, p])
);

const FY_MONTH_DEFS = [
  { month: "Apr", slipId: "ps-2026-04" },
  { month: "May", slipId: "ps-2026-05" },
  { month: "Jun", slipId: "ps-2026-06" },
  { month: "Jul", slipId: "ps-2026-07" },
  { month: "Aug", slipId: "ps-2026-08" },
  { month: "Sep", slipId: "ps-2026-09" },
  { month: "Oct", slipId: "ps-2026-10" },
  { month: "Nov", slipId: "ps-2026-11" },
  { month: "Dec", slipId: "ps-2026-12" },
  { month: "Jan", slipId: "ps-2027-01" },
  { month: "Feb", slipId: "ps-2027-02" },
  { month: "Mar", slipId: "ps-2027-03" },
] as const;

const monthlyTds = LATEST_PAID_EMPLOYEE_PAYSLIP.tdsCents; // ₹11,250.00 (post-hike current rate)

const fy2627Rows = FY_MONTH_DEFS.map(({ month, slipId }) => {
  const paid = FY_2627_SLIP_MAP.get(slipId);
  return {
    month,
    grossCents: paid ? paid.grossCents : monthlyGross,
    tdsCents: paid ? paid.tdsCents : monthlyTds,
    projected: !paid,
  };
});

const FY_MONTHS_ELAPSED = fy2627Rows.filter((r) => !r.projected).length; // 9 (Apr–Dec 2026 paid)
const FY_MONTHS_REMAINING = fy2627Rows.length - FY_MONTHS_ELAPSED; // 3 (Jan–Mar 2027 remaining)
const annualGross = fy2627Rows.reduce((sum, r) => sum + r.grossCents, 0); // ₹14,25,000.00
const taxableIncome = Math.max(0, annualGross - STANDARD_DEDUCTION_NEW_REGIME_CENTS);
const projectedAnnualTds = fy2627Rows.reduce((sum, r) => sum + r.tdsCents, 0); // ₹1,22,750.00
const tdsYtdCents = fy2627Rows
  .filter((r) => !r.projected)
  .reduce((sum, r) => sum + r.tdsCents, 0); // ₹89,000.00
// Separate slab tax from 4% Health & Education Cess (matching Form 16 Part B)
const slabTaxCents = Math.round((projectedAnnualTds * 100) / 104);
const cessCents = projectedAnnualTds - slabTaxCents;

const monthlyTdsSchedule: MonthlyTdsEntry[] = fy2627Rows.map((r) => ({
  month: r.month,
  amountCents: r.tdsCents,
  projected: r.projected,
}));

function sumQuarterRows(startIdx: number, endIdx: number) {
  const slice = fy2627Rows.slice(startIdx, endIdx);
  return {
    grossPaidCents: slice.reduce((sum, r) => sum + r.grossCents, 0),
    tdsDeductedCents: slice.reduce((sum, r) => sum + r.tdsCents, 0),
  };
}

export const EMPLOYEE_FORM_16: Form16Summary = {
  financialYear: "FY 2026-27",
  assessmentYear: "AY 2027-28",
  employerName: "Vetanam Technologies Pvt. Ltd.",
  employerTanMask: "BLRV••••9K",
  employeeNumber: EMPLOYEE_PROFILE.employeeId,
  employeeDesignation: EMPLOYEE_PROFILE.designation,
  employeePanMask: EMPLOYEE_PROFILE.panMask,
  regime: EMPLOYEE_PROFILE.taxRegime,
  form16Enclosed: true,
  form12baEnclosed: true,
  perquisitesForm12baCents: 0,
  monthsElapsed: FY_MONTHS_ELAPSED,
  monthsRemaining: FY_MONTHS_REMAINING,
  annualGrossCents: annualGross,
  standardDeductionCents: STANDARD_DEDUCTION_NEW_REGIME_CENTS,
  exemptionsSection10Cents: 0,
  taxableIncomeCents: taxableIncome,
  slabTaxCents,
  rebate87ACents: 0,
  cessCents,
  annualTaxProjectedCents: projectedAnnualTds,
  tdsPreviousEmployerCents: 0,
  tdsDeductedYtdCents: tdsYtdCents,
  taxRemainingToDeductCents: Math.max(0, projectedAnnualTds - tdsYtdCents),
  remainingMonthlyTdsCents: monthlyTds,
  monthlyTdsSchedule,
  status: "provisional",
  quarters: [
    {
      quarter: "Q1",
      periodRange: "Apr – Jun 2026",
      receiptNumber: "Q1FY27-24Q-884120",
      ...sumQuarterRows(0, 3),
      status: "filed",
    },
    {
      quarter: "Q2",
      periodRange: "Jul – Sep 2026",
      receiptNumber: "Q2FY27-24Q-912045",
      ...sumQuarterRows(3, 6),
      status: "filed",
    },
    {
      quarter: "Q3",
      periodRange: "Oct – Dec 2026",
      receiptNumber: "Q3FY27-24Q-PENDING",
      ...sumQuarterRows(6, 9),
      status: "in_progress",
    },
    {
      quarter: "Q4",
      periodRange: "Jan – Mar 2027",
      receiptNumber: null,
      ...sumQuarterRows(9, 12),
      status: "upcoming",
    },
  ],
};

export const EMPLOYEE_ONBOARDING_CHECKLIST: OnboardingChecklistItem[] = [
  {
    id: "chk-pan",
    label: "PAN Card & Income Tax Verification",
    category: "Identity",
    verifiedDate: "2023-07-06",
    status: "verified",
  },
  {
    id: "chk-aadhaar",
    label: "Aadhaar e-KYC & Address Proof",
    category: "Identity",
    verifiedDate: "2023-07-06",
    status: "verified",
  },
  {
    id: "chk-bank",
    label: "HDFC Bank Direct Deposit (IFSC & Penny Drop)",
    category: "Banking",
    verifiedDate: "2023-07-08",
    status: "verified",
  },
  {
    id: "chk-epf",
    label: "EPF Form 11 & UAN Linking",
    category: "Statutory",
    verifiedDate: "2023-07-10",
    status: "verified",
  },
  {
    id: "chk-gratuity",
    label: "Gratuity Nomination (Form F)",
    category: "Statutory",
    verifiedDate: "2023-07-10",
    status: "verified",
  },
  {
    id: "chk-nda",
    label: "Employment Agreement & Confidentiality NDA",
    category: "Policy",
    verifiedDate: "2023-07-10",
    status: "verified",
  },
  {
    id: "chk-bgv",
    label: "Background & Prior Experience Verification",
    category: "Policy",
    verifiedDate: "2023-07-19",
    status: "verified",
  },
  {
    id: "chk-gmc",
    label: "Group Health Insurance Enrolment (4 Members)",
    category: "Statutory",
    verifiedDate: "2026-04-01",
    status: "verified",
  },
];

export interface SalaryHikeRecord {
  id: string;
  effectiveDate: string;
  label: string;
  previousMonthlyGrossCents: number | null;
  newMonthlyGrossCents: number;
  hikePercent: number | null;
  note: string;
}

export interface EmployeeAsset {
  id: string;
  item: string;
  brandModel: string;
  serialMask: string;
  assignedDate: string;
  condition: "Good" | "New";
}

export interface TeamMemberNode {
  id: string;
  name: string;
  role: string;
  department: string;
  level: "manager" | "self" | "peer";
}

export interface EmployeeRewardItem {
  id: string;
  type: "Offer" | "Coupon" | "Gift Card";
  title: string;
  partner: string;
  valueLabel: string;
  validUntil: string;
  status: "Available" | "Estimate";
}

export const EMPLOYEE_HIKE_HISTORY: SalaryHikeRecord[] = [
  {
    id: "hike-2025-join",
    effectiveDate: "2025-09-01",
    label: "Joining Pay",
    previousMonthlyGrossCents: null,
    newMonthlyGrossCents: 11_000_000, // ₹1,10,000.00/mo
    hikePercent: null,
    note: "Starting salary as Senior Software Engineer.",
  },
  {
    id: "hike-2026-appraisal",
    effectiveDate: "2026-09-01",
    label: "Annual Hike (1 Year)",
    previousMonthlyGrossCents: 11_000_000,
    newMonthlyGrossCents: monthlyGross, // ₹1,25,000.00/mo
    hikePercent: Math.round(((monthlyGross - 11_000_000) / 11_000_000) * 1000) / 10,
    note: "Applied in payroll from September 2026 onwards.",
  },
];

export const EMPLOYEE_ASSETS: EmployeeAsset[] = [
  {
    id: "ast-laptop-01",
    item: "Work Laptop",
    brandModel: "MacBook Pro 14\" (M3 Pro)",
    serialMask: "C02••••4G9L",
    assignedDate: "2025-09-01",
    condition: "Good",
  },
  {
    id: "ast-monitor-01",
    item: "External Monitor",
    brandModel: "Dell UltraSharp 27\" 4K",
    serialMask: "CN-••••-7120",
    assignedDate: "2025-09-08",
    condition: "Good",
  },
  {
    id: "ast-badge-01",
    item: "Office Access Card",
    brandModel: "RFID Smart Badge",
    serialMask: "VTN-••••-042",
    assignedDate: "2025-09-01",
    condition: "Good",
  },
];

export const EMPLOYEE_TEAM_TREE: TeamMemberNode[] = [
  {
    id: "team-mgr-01",
    name: "A. Chowdary",
    role: "Founder & Approval Authority",
    department: "Executive",
    level: "manager",
  },
  {
    id: "team-self-01",
    name: FEATURED_EMPLOYEE.name,
    role: FEATURED_EMPLOYEE.role,
    department: FEATURED_EMPLOYEE.department,
    level: "self",
  },
  {
    id: "team-peer-01",
    name: "Platform Payroll Ops",
    role: "Payroll & Compliance Support",
    department: "Finance & HR",
    level: "peer",
  },
];

export const EMPLOYEE_REWARDS: EmployeeRewardItem[] = [
  {
    id: "rwd-01",
    type: "Gift Card",
    title: "Festival Gift Voucher",
    partner: "Amazon Pay",
    valueLabel: "₹2,500",
    validUntil: "Mar 31, 2027",
    status: "Available",
  },
  {
    id: "rwd-02",
    type: "Coupon",
    title: "Health Checkup Pass",
    partner: "Apollo Diagnostics",
    valueLabel: "1 Free Full-Body Checkup",
    validUntil: "Mar 31, 2027",
    status: "Available",
  },
  {
    id: "rwd-03",
    type: "Offer",
    title: "Learning & Certification Credit",
    partner: "Company Reimbursement",
    valueLabel: "Up to ₹15,000 / yr",
    validUntil: "Mar 31, 2027",
    status: "Available",
  },
];

export const EMPLOYEE_TOTAL_RECEIVED = (() => {
  const paidSlips = EMPLOYEE_PAYSLIPS.filter((p) => p.status === "paid");
  return {
    paidCount: paidSlips.length,
    totalNetReceivedCents: paidSlips.reduce((sum, p) => sum + p.netCents, 0),
    totalExtraCuttingCents: 0, // Non-statutory deductions on shared payslips
  };
})();

export const EMPLOYEE_LIFECYCLE_MILESTONES: LifecycleMilestone[] = [
  {
    id: "ms-join",
    title: "Joined Company",
    dateLabel: "Sep 1, 2025",
    description: "Career started here. KYC, PF Form 11 & bank linked.",
    status: "completed",
  },
  {
    id: "ms-confirm",
    title: "Confirmed Permanent",
    dateLabel: "Mar 1, 2026",
    description: "Probation completed; confirmed as Full-Time Permanent.",
    status: "completed",
  },
  {
    id: "ms-hike",
    title: "Annual Salary Hike",
    dateLabel: "Sep 1, 2026",
    description: "Revised from ₹1,10,000 to ₹1,25,000/mo (+13.6%).",
    status: "completed",
  },
  {
    id: "ms-payroll",
    title: "Current Monthly Payroll",
    dateLabel: CURRENT_PERIOD_LABEL,
    description: `Next payout est. ${EMPLOYEE_PAYSLIPS[0].payDate}.`,
    status: "active",
  },
  {
    id: "ms-tax",
    title: "Form 16 & ITR",
    dateLabel: "FY 2026-27",
    description: "Estimate only until Q4 filing (Form 16 by Jun 15, 2027).",
    status: "active",
  },
  {
    id: "ms-fnf",
    title: "Final Settlement",
    dateLabel: "When Leaving",
    description: "Calculated only when you leave the company.",
    status: "upcoming",
  },
];

/**
 * Pure Full & Final (FnF) Settlement estimator synchronized with salary,
 * earned leave balance, and Payment of Gratuity Act (5-yr rule).
 */
export function calculateFnfSettlement(params: {
  monthlyGrossCents: number;
  monthlyBasicCents: number;
  earnedLeaveDays: number;
  bonusCents: number;
  monthlyEpfCents: number;
  monthlyPtCents: number;
  monthlyTdsCents: number;
  noticeShortfallDays?: number;
  exitIsoDate?: string;
}): FullAndFinalSettlement {
  const exitIsoDate = params.exitIsoDate ?? "2027-01-31";
  const noticeShortfallDays = Math.max(0, params.noticeShortfallDays ?? 0);
  const tenure = calculateTenure(EMPLOYEE_PROFILE.dateOfJoining, exitIsoDate);

  // Gratuity eligibility under Payment of Gratuity Act, 1972 (5 continuous years)
  const gratuityEligible = tenure.years >= 5;
  const gratuityCents = gratuityEligible
    ? Math.round((params.monthlyBasicCents * 15 * tenure.years) / 26)
    : 0;

  // Leave encashment on Basic pay / 30 days
  const leaveEncashmentCents = Math.round(
    (params.monthlyBasicCents / 30) * params.earnedLeaveDays
  );

  const proratedSalaryCents = params.monthlyGrossCents;
  const bonusAccruedCents = params.bonusCents;
  const totalEarningsCents =
    proratedSalaryCents +
    leaveEncashmentCents +
    gratuityCents +
    bonusAccruedCents;

  const noticeShortfallCents = Math.round(
    (params.monthlyGrossCents / 30) * noticeShortfallDays
  );

  const totalRecoveriesCents =
    noticeShortfallCents +
    params.monthlyEpfCents +
    params.monthlyPtCents +
    params.monthlyTdsCents;

  return {
    hypotheticalExitDate: exitIsoDate,
    tenureYears: tenure.years,
    tenureMonths: tenure.months,
    tenureDisplay: tenure.display,
    gratuityEligible,
    gratuityFormulaNote: gratuityEligible
      ? "(Last Basic × 15 × Completed Years) ÷ 26"
      : `Eligible after 5 years of continuous service (${Math.max(
          0,
          5 - tenure.years
        )} yr${5 - tenure.years === 1 ? "" : "s"} remaining from current date).`,
    earnings: {
      proratedSalaryCents,
      leaveEncashmentCents,
      gratuityCents,
      bonusAccruedCents,
      totalEarningsCents,
    },
    recoveries: {
      noticeShortfallCents,
      epfCents: params.monthlyEpfCents,
      professionalTaxCents: params.monthlyPtCents,
      tdsCents: params.monthlyTdsCents,
      totalRecoveriesCents,
    },
    netPayableCents: totalEarningsCents - totalRecoveriesCents,
    leaveEncashmentDays: params.earnedLeaveDays,
    noticeShortfallDays,
  };
}

export const EMPLOYEE_FNF_PREVIEW: FullAndFinalSettlement =
  calculateFnfSettlement({
    monthlyGrossCents: monthlyGross,
    monthlyBasicCents: monthlyBasic,
    earnedLeaveDays: EMPLOYEE_PROFILE.earnedLeaveBalanceDays,
    bonusCents: LATEST_PAID_EMPLOYEE_PAYSLIP.bonusCents,
    monthlyEpfCents: LATEST_PAID_EMPLOYEE_PAYSLIP.epfCents,
    monthlyPtCents: LATEST_PAID_EMPLOYEE_PAYSLIP.professionalTaxCents,
    monthlyTdsCents: LATEST_PAID_EMPLOYEE_PAYSLIP.tdsCents,
    noticeShortfallDays: 0,
    exitIsoDate: "2027-01-31",
  });

export interface FinancialYearOption {
  /** e.g. "2026-27" (used safely in URL query params) */
  key: string;
  /** e.g. "FY 2026-27" */
  label: string;
  /** e.g. "AY 2027-28" */
  assessmentYear: string;
  startYear: number;
  endYear: number;
  startIso: string;
  endIso: string;
}

/**
 * Returns the Indian Financial Year (Apr 1 – Mar 31) containing the given ISO date.
 */
export function getFinancialYearForDate(isoDate: string): FinancialYearOption {
  const date = new Date(`${isoDate}T00:00:00Z`);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1; // 1-12
  const startYear = month >= 4 ? year : year - 1;
  const endYear = startYear + 1;
  const endShort = String(endYear).slice(-2);
  const ayEndShort = String(endYear + 1).slice(-2);

  return {
    key: `${startYear}-${endShort}`,
    label: `FY ${startYear}-${endShort}`,
    assessmentYear: `AY ${endYear}-${ayEndShort}`,
    startYear,
    endYear,
    startIso: `${startYear}-04-01`,
    endIso: `${endYear}-03-31`,
  };
}

/**
 * Returns all Indian Financial Years from dateOfJoining through referenceIsoDate,
 * newest first. Returns [] if joining date is after reference date.
 */
export function getAvailableFinancialYears(
  dateOfJoining: string,
  referenceIsoDate: string = CURRENT_REF_DATE
): FinancialYearOption[] {
  if (!dateOfJoining || dateOfJoining > referenceIsoDate) {
    return [];
  }
  const startFy = getFinancialYearForDate(dateOfJoining);
  const currentFy = getFinancialYearForDate(referenceIsoDate);
  const options: FinancialYearOption[] = [];

  for (let yr = currentFy.startYear; yr >= startFy.startYear; yr -= 1) {
    const endYear = yr + 1;
    const endShort = String(endYear).slice(-2);
    const ayEndShort = String(endYear + 1).slice(-2);
    options.push({
      key: `${yr}-${endShort}`,
      label: `FY ${yr}-${endShort}`,
      assessmentYear: `AY ${endYear}-${ayEndShort}`,
      startYear: yr,
      endYear,
      startIso: `${yr}-04-01`,
      endIso: `${endYear}-03-31`,
    });
  }

  return options;
}

/**
 * Derives the Indian Financial Year key (e.g. "2025-26") from a payslip id
 * formatted as "ps-YYYY-MM".
 */
export function getFinancialYearKeyFromPayslipId(slipId: string): string | null {
  const match = /^ps-(\d{4})-(\d{2})$/.exec(slipId);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  const startYear = month >= 4 ? year : year - 1;
  return `${startYear}-${String(startYear + 1).slice(-2)}`;
}

const MONTH_SHORT_TO_NUMBER: Record<string, number> = {
  Jan: 1,
  Feb: 2,
  Mar: 3,
  Apr: 4,
  May: 5,
  Jun: 6,
  Jul: 7,
  Aug: 8,
  Sep: 9,
  Oct: 10,
  Nov: 11,
  Dec: 12,
};

/**
 * Derives the Indian Financial Year key (e.g. "2026-27") from a ledger period
 * label like "December 2026" or "January 2027".
 */
export function getFinancialYearKeyFromPeriod(periodLabel: string): string | null {
  const match = /^([A-Za-z]{3})[A-Za-z]*\s+(\d{4})$/.exec(periodLabel.trim());
  if (!match) return null;
  const month = MONTH_SHORT_TO_NUMBER[match[1]];
  const year = Number(match[2]);
  if (!month) return null;
  const startYear = month >= 4 ? year : year - 1;
  return `${startYear}-${String(startYear + 1).slice(-2)}`;
}

export const EMPLOYEE_AVAILABLE_FINANCIAL_YEARS = getAvailableFinancialYears(
  EMPLOYEE_PROFILE.dateOfJoining
);

const FY_MONTH_ORDER = [
  { month: "Apr", num: "04", offset: 0 },
  { month: "May", num: "05", offset: 0 },
  { month: "Jun", num: "06", offset: 0 },
  { month: "Jul", num: "07", offset: 0 },
  { month: "Aug", num: "08", offset: 0 },
  { month: "Sep", num: "09", offset: 0 },
  { month: "Oct", num: "10", offset: 0 },
  { month: "Nov", num: "11", offset: 0 },
  { month: "Dec", num: "12", offset: 0 },
  { month: "Jan", num: "01", offset: 1 },
  { month: "Feb", num: "02", offset: 1 },
  { month: "Mar", num: "03", offset: 1 },
] as const;

const ALL_PAID_SLIPS_BY_ID = new Map(
  EMPLOYEE_PAYSLIPS.filter((p) => p.status === "paid").map((p) => [p.id, p])
);

/**
 * Builds a reconciled Form 16 summary strictly for the requested Indian Financial
 * Year from actual issued payslips (plus projections only for future months in
 * the active FY). Unrecognized keys fall back safely to the active FY.
 */
export function getForm16ForFinancialYear(fyKey?: string): Form16Summary {
  const activeFy = getFinancialYearForDate(CURRENT_REF_DATE);
  const allowed = EMPLOYEE_AVAILABLE_FINANCIAL_YEARS.find(
    (opt) => opt.key === fyKey
  );
  if (!allowed || allowed.key === activeFy.key) {
    return EMPLOYEE_FORM_16;
  }

  const isCompletedFy = allowed.endYear < activeFy.endYear;
  const rows = FY_MONTH_ORDER.map(({ month, num, offset }) => {
    const yr = allowed.startYear + offset;
    const slipId = `ps-${yr}-${num}`;
    const paid = ALL_PAID_SLIPS_BY_ID.get(slipId);
    const projected = !isCompletedFy && !paid;
    return {
      month,
      grossCents: paid ? paid.grossCents : 0,
      tdsCents: paid ? paid.tdsCents : 0,
      projected,
      paid: Boolean(paid),
    };
  });

  const annualGrossCents = rows.reduce((sum, r) => sum + r.grossCents, 0);
  const tdsDeductedYtdCents = rows
    .filter((r) => r.paid)
    .reduce((sum, r) => sum + r.tdsCents, 0);
  const taxCalc = calculateNewRegimeTaxFy2627(annualGrossCents);
  const monthsElapsed = rows.filter((r) => r.paid).length;
  const monthsRemaining = rows.filter((r) => r.projected).length;

  const quarterSum = (start: number, end: number) => {
    const slice = rows.slice(start, end);
    return {
      grossPaidCents: slice.reduce((sum, r) => sum + r.grossCents, 0),
      tdsDeductedCents: slice.reduce((sum, r) => sum + r.tdsCents, 0),
    };
  };

  return {
    financialYear: allowed.label,
    assessmentYear: allowed.assessmentYear,
    employerName: EMPLOYEE_FORM_16.employerName,
    employerTanMask: EMPLOYEE_FORM_16.employerTanMask,
    employeeNumber: EMPLOYEE_PROFILE.employeeId,
    employeeDesignation: EMPLOYEE_PROFILE.designation,
    employeePanMask: EMPLOYEE_PROFILE.panMask,
    regime: EMPLOYEE_PROFILE.taxRegime,
    form16Enclosed: true,
    form12baEnclosed: true,
    perquisitesForm12baCents: 0,
    monthsElapsed,
    monthsRemaining,
    annualGrossCents,
    standardDeductionCents: taxCalc.standardDeductionCents,
    exemptionsSection10Cents: 0,
    taxableIncomeCents: taxCalc.taxableIncomeCents,
    slabTaxCents: taxCalc.slabTaxCents,
    rebate87ACents: taxCalc.rebate87ACents,
    cessCents: taxCalc.cessCents,
    annualTaxProjectedCents: taxCalc.totalTaxCents,
    tdsPreviousEmployerCents: 0,
    tdsDeductedYtdCents,
    taxRemainingToDeductCents: Math.max(
      0,
      taxCalc.totalTaxCents - tdsDeductedYtdCents
    ),
    remainingMonthlyTdsCents: 0,
    monthlyTdsSchedule: rows.map((r) => ({
      month: r.month,
      amountCents: r.tdsCents,
      projected: r.projected,
    })),
    status: isCompletedFy ? "final_issued" : "provisional",
    quarters: [
      {
        quarter: "Q1",
        periodRange: `Apr – Jun ${allowed.startYear}`,
        receiptNumber: `Q1FY${String(allowed.endYear).slice(-2)}-24Q-FILED`,
        ...quarterSum(0, 3),
        status: "filed",
      },
      {
        quarter: "Q2",
        periodRange: `Jul – Sep ${allowed.startYear}`,
        receiptNumber: `Q2FY${String(allowed.endYear).slice(-2)}-24Q-FILED`,
        ...quarterSum(3, 6),
        status: "filed",
      },
      {
        quarter: "Q3",
        periodRange: `Oct – Dec ${allowed.startYear}`,
        receiptNumber: `Q3FY${String(allowed.endYear).slice(-2)}-24Q-FILED`,
        ...quarterSum(6, 9),
        status: "filed",
      },
      {
        quarter: "Q4",
        periodRange: `Jan – Mar ${allowed.endYear}`,
        receiptNumber: `Q4FY${String(allowed.endYear).slice(-2)}-24Q-FILED`,
        ...quarterSum(9, 12),
        status: "filed",
      },
    ],
  };
}

export const EMPLOYEE_DOCUMENTS: EmployeeDocumentItem[] = [
  {
    id: "doc-offer",
    title: "Offer Letter",
    category: "Joining",
    referenceNo: "VTN-OFR-2025-0042",
    issuedDate: "2025-08-18",
    status: "available",
  },
  {
    id: "doc-appt",
    title: "Appointment Letter",
    category: "Joining",
    referenceNo: "VTN-APT-2025-0042",
    issuedDate: "2025-09-01",
    status: "available",
  },
  {
    id: "doc-confirm",
    title: "Confirmation Letter",
    category: "Joining",
    referenceNo: "VTN-CNF-2026-0042",
    issuedDate: "2026-03-01",
    status: "available",
  },
  {
    id: "doc-form16",
    title: "Form 16 (Part A & B) — FY 2026-27",
    category: "Tax",
    referenceNo: "VTN-F16-FY27-0042",
    issuedDate: "Estimate",
    status: "provisional",
  },
  {
    id: "doc-ecard",
    title: "Group Health Insurance e-Card",
    category: "Insurance",
    referenceNo: EMPLOYEE_INSURANCE_POLICIES[0].ecardId,
    issuedDate: "2026-04-01",
    status: "available",
  },
];
