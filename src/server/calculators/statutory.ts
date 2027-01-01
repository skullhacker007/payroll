/**
 * Pure, database-rule-driven statutory & income-tax calculators.
 * Zero hardcoded tax rates or slab constants live here: every rate, cap,
 * and slab is passed in from `tax.statutory_parameters` and `tax.tax_slabs`.
 * All money values are integer minor units (paise / cents).
 */

export interface StatutoryParameterRow {
  code: string;
  valueCents: number | null;
  valueBps: number | null;
}

export interface TaxSlabRow {
  sortOrder: number;
  upperLimitCents: number | null;
  rateBps: number;
}

export interface StatutoryRuleSet {
  fyKey: string;
  standardDeductionCents: number;
  rebate87AMaxIncomeCents: number;
  rebate87AMaxAmountCents: number;
  cessBps: number;
  epfWageCapCents: number;
  epfEmployeeBps: number;
  epfEmployerBps: number;
  epsEmployerBps: number;
  epsMonthlyMaxCents: number;
  epfAdminEdliBps: number;
  esiWageCeilingCents: number;
  esiEmployeeBps: number;
  esiEmployerBps: number;
  professionalTaxMonthlyCents: number;
  basicShareOfGrossBps: number;
  hraShareOfBasicBps: number;
  slabs: TaxSlabRow[];
}

export interface AnnualTaxBreakdown {
  standardDeductionCents: number;
  taxableIncomeCents: number;
  slabTaxCents: number;
  rebate87ACents: number;
  marginalReliefCents: number;
  cessCents: number;
  totalTaxCents: number;
}

export interface MonthlyEpfBreakdown {
  epfWageBaseCents: number;
  employeeEpfCents: number;
  employerEpsCents: number;
  employerEpfCents: number;
  adminEdliCents: number;
}

export interface MonthlyEsiBreakdown {
  applicable: boolean;
  employeeEsiCents: number;
  employerEsiCents: number;
}

export interface MonthlyPayrollDeductionResult {
  basicCents: number;
  hraCents: number;
  specialAllowanceCents: number;
  epf: MonthlyEpfBreakdown;
  esi: MonthlyEsiBreakdown;
  professionalTaxCents: number;
  monthlyTdsCents: number;
  effectiveTdsRateBps: number;
  totalEmployeeDeductionsCents: number;
  statutoryDeductionsExTdsCents: number;
  netCents: number;
}

function readRequiredParam(
  byCode: Map<string, StatutoryParameterRow>,
  code: string,
  field: "valueCents" | "valueBps",
  fyKey: string
): number {
  const row = byCode.get(code);
  const val = row?.[field];
  if (typeof val !== "number" || !Number.isFinite(val)) {
    throw new Error(
      `Missing statutory parameter "${code}.${field}" for FY ${fyKey}.`
    );
  }
  return val;
}

/**
 * Converts rows from `tax.statutory_parameters` and `tax.tax_slabs`
 * into a validated, typed rule set for calculation.
 */
export function buildRuleSetFromRows(
  fyKey: string,
  parameters: readonly StatutoryParameterRow[],
  slabs: readonly TaxSlabRow[]
): StatutoryRuleSet {
  if (slabs.length === 0) {
    throw new Error(`No tax slabs configured for FY ${fyKey}.`);
  }

  const byCode = new Map(parameters.map((p) => [p.code, p]));
  const sortedSlabs = [...slabs].sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    fyKey,
    standardDeductionCents: readRequiredParam(
      byCode,
      "standard_deduction_new",
      "valueCents",
      fyKey
    ),
    rebate87AMaxIncomeCents: readRequiredParam(
      byCode,
      "rebate_87a_max_income",
      "valueCents",
      fyKey
    ),
    rebate87AMaxAmountCents: readRequiredParam(
      byCode,
      "rebate_87a_max_amount",
      "valueCents",
      fyKey
    ),
    cessBps: readRequiredParam(byCode, "health_education_cess", "valueBps", fyKey),
    epfWageCapCents: readRequiredParam(byCode, "epf_wage_cap", "valueCents", fyKey),
    epfEmployeeBps: readRequiredParam(byCode, "epf_employee_rate", "valueBps", fyKey),
    epfEmployerBps: readRequiredParam(byCode, "epf_employer_rate", "valueBps", fyKey),
    epsEmployerBps: readRequiredParam(byCode, "eps_employer_rate", "valueBps", fyKey),
    epsMonthlyMaxCents: readRequiredParam(byCode, "eps_monthly_max", "valueCents", fyKey),
    epfAdminEdliBps: readRequiredParam(byCode, "epf_admin_edli_rate", "valueBps", fyKey),
    esiWageCeilingCents: readRequiredParam(
      byCode,
      "esi_wage_ceiling",
      "valueCents",
      fyKey
    ),
    esiEmployeeBps: readRequiredParam(byCode, "esi_employee_rate", "valueBps", fyKey),
    esiEmployerBps: readRequiredParam(byCode, "esi_employer_rate", "valueBps", fyKey),
    professionalTaxMonthlyCents: readRequiredParam(
      byCode,
      "professional_tax_monthly",
      "valueCents",
      fyKey
    ),
    basicShareOfGrossBps: readRequiredParam(
      byCode,
      "basic_share_of_gross",
      "valueBps",
      fyKey
    ),
    hraShareOfBasicBps: readRequiredParam(
      byCode,
      "hra_share_of_basic",
      "valueBps",
      fyKey
    ),
    slabs: sortedSlabs,
  };
}

/**
 * Computes annual income tax using DB-loaded slabs, standard deduction,
 * Section 87A rebate with marginal relief, and Health & Education Cess.
 */
export function calculateAnnualIncomeTax(
  annualGrossCents: number,
  rules: StatutoryRuleSet
): AnnualTaxBreakdown {
  const safeGross = Math.max(0, Math.round(annualGrossCents));
  const taxableIncomeCents = Math.max(0, safeGross - rules.standardDeductionCents);

  let prevLimit = 0;
  let slabTaxCents = 0;
  for (const slab of rules.slabs) {
    if (taxableIncomeCents <= prevLimit) break;
    const upper = slab.upperLimitCents ?? Number.POSITIVE_INFINITY;
    const taxableInBand = Math.min(taxableIncomeCents, upper) - prevLimit;
    slabTaxCents += Math.round((taxableInBand * slab.rateBps) / 10_000);
    prevLimit = upper;
  }

  const rebate87ACents =
    taxableIncomeCents <= rules.rebate87AMaxIncomeCents
      ? Math.min(slabTaxCents, rules.rebate87AMaxAmountCents)
      : 0;

  let taxAfterRebate = Math.max(0, slabTaxCents - rebate87ACents);
  let marginalReliefCents = 0;

  // Section 87A marginal relief: tax before cess cannot exceed income above threshold.
  if (taxableIncomeCents > rules.rebate87AMaxIncomeCents) {
    const excessIncome = taxableIncomeCents - rules.rebate87AMaxIncomeCents;
    if (taxAfterRebate > excessIncome) {
      marginalReliefCents = taxAfterRebate - excessIncome;
      taxAfterRebate = excessIncome;
    }
  }

  const cessCents = Math.round((taxAfterRebate * rules.cessBps) / 10_000);

  return {
    standardDeductionCents: rules.standardDeductionCents,
    taxableIncomeCents,
    slabTaxCents,
    rebate87ACents,
    marginalReliefCents,
    cessCents,
    totalTaxCents: taxAfterRebate + cessCents,
  };
}

/**
 * Computes monthly EPF/EPS/Admin+EDLI contributions.
 * By default wages are capped at `rules.epfWageCapCents` (statutory cap).
 */
export function calculateMonthlyEpf(
  monthlyBasicCents: number,
  rules: StatutoryRuleSet,
  options?: { capAtStatutoryWage?: boolean }
): MonthlyEpfBreakdown {
  const safeBasic = Math.max(0, Math.round(monthlyBasicCents));
  const useCap = options?.capAtStatutoryWage ?? true;
  const epfWageBaseCents = useCap
    ? Math.min(safeBasic, rules.epfWageCapCents)
    : safeBasic;

  const employeeEpfCents = Math.round(
    (epfWageBaseCents * rules.epfEmployeeBps) / 10_000
  );
  const cappedBasic = Math.min(safeBasic, rules.epfWageCapCents);
  const employerEpsCents =
    cappedBasic >= rules.epfWageCapCents
      ? rules.epsMonthlyMaxCents
      : Math.min(
          rules.epsMonthlyMaxCents,
          Math.round((cappedBasic * rules.epsEmployerBps) / 10_000)
        );
  const totalEmployerTarget = Math.round(
    (epfWageBaseCents * rules.epfEmployerBps) / 10_000
  );
  const employerEpfCents = Math.max(0, totalEmployerTarget - employerEpsCents);
  const adminEdliCents = Math.round(
    (Math.min(safeBasic, rules.epfWageCapCents) * rules.epfAdminEdliBps) / 10_000
  );

  return {
    epfWageBaseCents,
    employeeEpfCents,
    employerEpsCents,
    employerEpfCents,
    adminEdliCents,
  };
}

/**
 * Computes monthly ESI contributions when gross pay is within the statutory ceiling.
 */
export function calculateMonthlyEsi(
  monthlyGrossCents: number,
  rules: StatutoryRuleSet
): MonthlyEsiBreakdown {
  const safeGross = Math.max(0, Math.round(monthlyGrossCents));
  if (safeGross <= 0 || safeGross > rules.esiWageCeilingCents) {
    return { applicable: false, employeeEsiCents: 0, employerEsiCents: 0 };
  }

  return {
    applicable: true,
    employeeEsiCents: Math.round((safeGross * rules.esiEmployeeBps) / 10_000),
    employerEsiCents: Math.round((safeGross * rules.esiEmployerBps) / 10_000),
  };
}

/**
 * Single unified monthly gross-to-net calculation derived strictly from DB rules.
 */
export function calculateMonthlyPayrollBreakdown(
  monthlyGrossCents: number,
  rules: StatutoryRuleSet,
  options?: { capEpfAtStatutoryWage?: boolean }
): MonthlyPayrollDeductionResult {
  const safeGross = Math.max(0, Math.round(monthlyGrossCents));
  const basicCents = Math.round((safeGross * rules.basicShareOfGrossBps) / 10_000);
  const hraCents = Math.round((basicCents * rules.hraShareOfBasicBps) / 10_000);
  const specialAllowanceCents = Math.max(0, safeGross - basicCents - hraCents);

  const epf = calculateMonthlyEpf(basicCents, rules, {
    capAtStatutoryWage: options?.capEpfAtStatutoryWage ?? true,
  });
  const esi = calculateMonthlyEsi(safeGross, rules);
  const professionalTaxCents = safeGross > 0 ? rules.professionalTaxMonthlyCents : 0;

  const annualTax = calculateAnnualIncomeTax(safeGross * 12, rules);
  const monthlyTdsCents = Math.round(annualTax.totalTaxCents / 12);
  const effectiveTdsRateBps =
    safeGross > 0 ? Math.round((monthlyTdsCents * 10_000) / safeGross) : 0;

  const statutoryDeductionsExTdsCents =
    epf.employeeEpfCents + esi.employeeEsiCents + professionalTaxCents;
  const totalEmployeeDeductionsCents =
    statutoryDeductionsExTdsCents + monthlyTdsCents;
  const netCents = Math.max(0, safeGross - totalEmployeeDeductionsCents);

  return {
    basicCents,
    hraCents,
    specialAllowanceCents,
    epf,
    esi,
    professionalTaxCents,
    monthlyTdsCents,
    effectiveTdsRateBps,
    totalEmployeeDeductionsCents,
    statutoryDeductionsExTdsCents,
    netCents,
  };
}
