import type {
  StatutoryParameterRow,
  TaxSlabRow,
} from "../../server/calculators/statutory";

export const ORG_SLUG = "vetanam-india";
export const ORG_NAME = "VETANAM Technologies Pvt Ltd";
export const ACTIVE_FY_KEY = "2026-27";

export const FY_2026_27_PARAMETERS: ReadonlyArray<
  StatutoryParameterRow & { label: string; sortOrder: number }
> = [
  { code: "standard_deduction_new", label: "Standard Deduction (New Regime)", valueCents: 7_500_000, valueBps: null, sortOrder: 1 },
  { code: "standard_deduction_old", label: "Standard Deduction (Old Regime)", valueCents: 5_000_000, valueBps: null, sortOrder: 2 },
  { code: "rebate_87a_max_income", label: "Section 87A Max Taxable Income", valueCents: 120_000_000, valueBps: null, sortOrder: 3 },
  { code: "rebate_87a_max_amount", label: "Section 87A Max Rebate", valueCents: 6_000_000, valueBps: null, sortOrder: 4 },
  { code: "health_education_cess", label: "Health & Education Cess", valueCents: null, valueBps: 400, sortOrder: 5 },
  { code: "epf_wage_cap", label: "EPF Statutory Monthly Wage Cap", valueCents: 1_500_000, valueBps: null, sortOrder: 10 },
  { code: "epf_employee_rate", label: "EPF Employee Contribution Rate", valueCents: null, valueBps: 1200, sortOrder: 11 },
  { code: "epf_employer_rate", label: "EPF Employer Total Rate", valueCents: null, valueBps: 1200, sortOrder: 12 },
  { code: "eps_employer_rate", label: "EPS Employer Share Rate", valueCents: null, valueBps: 833, sortOrder: 13 },
  { code: "eps_monthly_max", label: "EPS Monthly Cap", valueCents: 125_000, valueBps: null, sortOrder: 14 },
  { code: "epf_admin_edli_rate", label: "EPF Admin + EDLI Rate", valueCents: null, valueBps: 100, sortOrder: 15 },
  { code: "esi_wage_ceiling", label: "ESI Monthly Gross Ceiling", valueCents: 2_100_000, valueBps: null, sortOrder: 20 },
  { code: "esi_employee_rate", label: "ESI Employee Rate", valueCents: null, valueBps: 75, sortOrder: 21 },
  { code: "esi_employer_rate", label: "ESI Employer Rate", valueCents: null, valueBps: 325, sortOrder: 22 },
  { code: "professional_tax_monthly", label: "Professional Tax (Monthly Default)", valueCents: 20_000, valueBps: null, sortOrder: 30 },
  { code: "basic_share_of_gross", label: "Basic Salary Share of Gross", valueCents: null, valueBps: 4000, sortOrder: 40 },
  { code: "hra_share_of_basic", label: "HRA Share of Basic", valueCents: null, valueBps: 5000, sortOrder: 41 },
];

export const FY_2026_27_NEW_REGIME_SLABS: ReadonlyArray<TaxSlabRow> = [
  { sortOrder: 1, upperLimitCents: 40_000_000, rateBps: 0 },
  { sortOrder: 2, upperLimitCents: 80_000_000, rateBps: 500 },
  { sortOrder: 3, upperLimitCents: 120_000_000, rateBps: 1000 },
  { sortOrder: 4, upperLimitCents: 160_000_000, rateBps: 1500 },
  { sortOrder: 5, upperLimitCents: 200_000_000, rateBps: 2000 },
  { sortOrder: 6, upperLimitCents: 240_000_000, rateBps: 2500 },
  { sortOrder: 7, upperLimitCents: null, rateBps: 3000 },
];

export const SALARY_BAND_SEEDS = [
  { id: "0-25k", label: "₹0 – ₹25K", minCents: 0, maxCents: 2_500_000, sortOrder: 1 },
  { id: "25k-50k", label: "₹25K – ₹50K", minCents: 2_500_001, maxCents: 5_000_000, sortOrder: 2 },
  { id: "50k-1l", label: "₹50K – ₹1L", minCents: 5_000_001, maxCents: 10_000_000, sortOrder: 3 },
  { id: "1l-1.5l", label: "₹1L – ₹1.5L", minCents: 10_000_001, maxCents: 15_000_000, sortOrder: 4 },
  { id: "gt-1.5l", label: "> ₹1.5L", minCents: 15_000_001, maxCents: null, sortOrder: 5 },
] as const;

export const ENGAGEMENT_TYPE_SEEDS = [
  {
    id: "permanent",
    label: "Permanent (Full-Time)",
    taxForm: "Form 16 (Sec 192)",
    epf: "Applicable",
    esi: "If ≤ ₹21k/mo",
    gratuity: "After 5 yrs",
    exitDocument: "Relieving & Experience",
    sortOrder: 1,
  },
  {
    id: "contract_to_hire",
    label: "Contract-to-Hire",
    taxForm: "Form 16A / Vendor 16",
    epf: "Per contract",
    esi: "Per contract",
    gratuity: "On conversion",
    exitDocument: "Contract Completion",
    sortOrder: 2,
  },
  {
    id: "internship",
    label: "Internship",
    taxForm: "Stipend (if taxable)",
    epf: "Not Applicable",
    esi: "Not Applicable",
    gratuity: "Not Applicable",
    exitDocument: "Internship Certificate",
    sortOrder: 3,
  },
  {
    id: "third_party",
    label: "Third-Party Payroll",
    taxForm: "Vendor Form 16",
    epf: "Via Vendor",
    esi: "Via Vendor",
    gratuity: "Via Vendor",
    exitDocument: "Vendor Relieving",
    sortOrder: 4,
  },
  {
    id: "consultant",
    label: "Consultant / Freelancer",
    taxForm: "Form 16A (Sec 194J)",
    epf: "Not Applicable",
    esi: "Not Applicable",
    gratuity: "Not Applicable",
    exitDocument: "Contract Closure",
    sortOrder: 5,
  },
] as const;

/**
 * Refuses to seed in production unless `--force-empty` is explicitly passed
 * and the caller verifies the database has no organizations yet.
 */
export function assertSafeSeedEnvironment(orgCount: number): void {
  const isProd = process.env.NODE_ENV === "production";
  const forceEmpty = process.argv.includes("--force-empty");

  if (isProd && !forceEmpty) {
    throw new Error(
      "Refusing to run seed in NODE_ENV=production. Pass --force-empty only for a brand-new empty database."
    );
  }
  if (isProd && forceEmpty && orgCount > 0) {
    throw new Error(
      "Refusing to run seed with --force-empty because organizations already exist."
    );
  }
}
