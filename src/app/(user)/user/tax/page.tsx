import { notFound } from "next/navigation";
import {
  CheckCircle2,
  Info,
  Landmark,
  ReceiptIndianRupee,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyPortalCard } from "@/components/user/empty-portal-card";
import { FinancialYearFilter } from "@/components/user/financial-year-filter";
import { PrintButton } from "@/components/user/print-button";
import { formatCurrency, formatStatusLabel } from "@/lib/utils";
import { getSession } from "@/server/auth/session";
import {
  calculateNewRegimeTaxFy2627,
  ESI_MONTHLY_WAGE_CEILING_CENTS,
  getAvailableFinancialYears,
  getFinancialYearKeyFromPeriod,
  getForm16ForFinancialYear,
  INDIA_ITR_TIMELINE_FY2627,
  INDIA_NEW_REGIME_SLABS_FY2627,
} from "@/server/services/employee-lifecycle";
import { getEmployeePortalData } from "@/server/services/employee-portal";

export const instant = false;

interface UserTaxPageProps {
  searchParams: Promise<{ fy?: string }>;
}

export default async function UserTaxPage({ searchParams }: UserTaxPageProps) {
  const session = await getSession();
  if (!session || session.role !== "user") {
    notFound();
  }

  const portal = getEmployeePortalData(session);

  if (
    !portal.hasPayrollData ||
    !portal.form16 ||
    !portal.epfSummary ||
    !portal.profile ||
    !portal.latestPaidPayslip
  ) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <div>
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Tax, Form 16, EPF, ESI &amp; TDS
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Populated strictly from issued payslips and employer Form 24Q filings.
          </p>
        </div>
        <EmptyPortalCard
          icon={ReceiptIndianRupee}
          title="No Tax or Statutory Records Yet"
          description="Once your PAN, UAN, tax regime, and first payroll cycle are completed, your Form 16 computation (with Slab Tax & 4% Cess), EPF deductions from shared payslips, ESI status, and TDS history will appear here."
          actionHref="/user/profile"
          actionLabel="Review Profile & IDs"
        />
      </div>
    );
  }

  const profile = portal.profile;
  const latestPs = portal.latestPaidPayslip;
  const { fy: requestedFy } = await searchParams;
  const fyOptions = getAvailableFinancialYears(profile.dateOfJoining);
  const selectedFyKey = fyOptions.some((o) => o.key === requestedFy)
    ? (requestedFy as string)
    : (fyOptions[0]?.key ?? "2026-27");
  const isActiveFy = selectedFyKey === fyOptions[0]?.key;
  const f16 = getForm16ForFinancialYear(selectedFyKey);
  const filteredEpfLedger = portal.sharedEpfLedger.filter(
    (row) => getFinancialYearKeyFromPeriod(row.period) === selectedFyKey
  );
  const epfSummary = {
    sharedPayslipCount: filteredEpfLedger.length,
    employeeSharedEpfCents: filteredEpfLedger.reduce(
      (sum, r) => sum + r.employeeEpfCents,
      0
    ),
    latestPayslipEpfCents: filteredEpfLedger[0]?.employeeEpfCents ?? 0,
    latestPayslipPeriod: filteredEpfLedger[0]?.period ?? f16.financialYear,
  };
  const visibleTdsSchedule = f16.monthlyTdsSchedule.filter(
    (entry) => !entry.projected && entry.amountCents > 0
  );
  const statutoryNewRegime = calculateNewRegimeTaxFy2627(f16.annualGrossCents);

  const stats = [
    {
      label: "Annual Taxable",
      value: formatCurrency(f16.taxableIncomeCents),
      detail: `${f16.financialYear} · ${f16.regime === "new" ? "New" : "Old"} Regime`,
      icon: ReceiptIndianRupee,
    },
    {
      label: "TDS Deducted YTD",
      value: formatCurrency(f16.tdsDeductedYtdCents),
      detail: `${f16.monthsElapsed} of 12 months`,
      icon: ShieldCheck,
    },
    {
      label: "EPF (Payslips)",
      value: formatCurrency(epfSummary.employeeSharedEpfCents),
      detail: `${epfSummary.sharedPayslipCount} shared payslips`,
      icon: Landmark,
    },
    {
      label: "ESI Status",
      value: profile.esiApplicable ? "Active" : "Exempt",
      detail: `Ceiling ${formatCurrency(ESI_MONTHLY_WAGE_CEILING_CENTS)}/mo`,
      icon: Info,
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Tax, Form 16, EPF, ESI &amp; TDS
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Your tax summary for {f16.financialYear} ({f16.assessmentYear}) —
            Form 16, PF from shared payslips, ESI status, and Professional Tax.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-nowrap">
          <FinancialYearFilter
            options={fyOptions.map((o) => ({ key: o.key, label: o.label }))}
            selectedKey={selectedFyKey}
          />
          <PrintButton label="Print Form 16 Summary" />
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, detail, icon: Icon }) => (
          <Card key={label} className="@container">
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-medium text-slate-500">
                  {label}
                </p>
                <Icon className="h-4 w-4 shrink-0 text-[#0B5FFF]" />
              </div>
              <p className="mt-2 truncate font-mono text-xl font-semibold tracking-tight text-[#0A2540]">
                {value}
              </p>
              <p className="mt-1 truncate text-xs text-slate-500">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="min-w-0">
              <CardTitle>Form 16 — Part B (Tax Summary)</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                {f16.employerName} · TAN {f16.employerTanMask} · Emp No.{" "}
                <span className="font-mono">{f16.employeeNumber}</span> · PAN{" "}
                {f16.employeePanMask}
              </p>
            </div>
            <Badge
              variant={f16.status === "final_issued" ? "success" : "warning"}
            >
              {f16.status === "final_issued" ? "Final" : "Estimate Only"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            <div className="divide-y divide-slate-100 rounded-lg bg-slate-50/70 text-sm">
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">Employee Designation</span>
                <span className="font-medium text-[#0A2540]">
                  {f16.employeeDesignation}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">
                  Form No. 16 / Form No. 12BA
                </span>
                <span className="flex items-center gap-1.5">
                  <Badge variant={f16.form16Enclosed ? "success" : "neutral"}>
                    16: {f16.form16Enclosed ? "YES" : "NO"}
                  </Badge>
                  <Badge variant={f16.form12baEnclosed ? "success" : "neutral"}>
                    12BA: {f16.form12baEnclosed ? "YES" : "NO"}
                  </Badge>
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">Gross Salary (Est. Annual)</span>
                <span className="font-mono font-medium text-[#0A2540]">
                  {formatCurrency(f16.annualGrossCents)}
                </span>
              </div>
              {f16.perquisitesForm12baCents > 0 && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <span className="text-slate-700">
                    Perquisites (Form 12BA)
                  </span>
                  <span className="font-mono text-[#0A2540]">
                    {formatCurrency(f16.perquisitesForm12baCents)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">
                  Standard Deduction ({f16.regime === "new" ? "New" : "Old"}{" "}
                  Regime)
                </span>
                <span className="font-mono text-slate-700">
                  -{formatCurrency(f16.standardDeductionCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">Exemptions (Section 10)</span>
                <span className="font-mono text-slate-700">
                  -{formatCurrency(f16.exemptionsSection10Cents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 font-semibold">
                <span className="text-[#0A2540]">Net Taxable Income</span>
                <span className="font-mono text-[#0A2540]">
                  {formatCurrency(f16.taxableIncomeCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">Tax on Taxable Income</span>
                <span className="font-mono text-[#0A2540]">
                  {formatCurrency(f16.slabTaxCents)}
                </span>
              </div>
              {f16.rebate87ACents > 0 && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <span className="text-slate-700">Rebate u/s 87A</span>
                  <span className="font-mono text-emerald-700">
                    -{formatCurrency(f16.rebate87ACents)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">
                  Health &amp; Education Cess (4%)
                </span>
                <span className="font-mono text-[#0A2540]">
                  {formatCurrency(f16.cessCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="font-medium text-slate-800">
                  Total Annual Tax (Est.)
                </span>
                <span className="font-mono font-semibold text-[#0B5FFF]">
                  {formatCurrency(f16.annualTaxProjectedCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">
                  TDS Deducted (Previous Employer)
                </span>
                <span className="font-mono text-slate-700">
                  {formatCurrency(f16.tdsPreviousEmployerCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">TDS Deducted YTD</span>
                <span className="font-mono text-emerald-700">
                  {formatCurrency(f16.tdsDeductedYtdCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">
                  Tax Remaining ({f16.monthsRemaining} mos left)
                </span>
                <span className="font-mono text-[#0A2540]">
                  {formatCurrency(f16.taxRemainingToDeductCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">
                  Monthly Projected TDS
                </span>
                <span className="font-mono text-[#0A2540]">
                  {formatCurrency(f16.remainingMonthlyTdsCents)}/mo
                </span>
              </div>
            </div>
            <p className="text-pretty text-xs text-slate-500">
              {f16.status === "final_issued"
                ? `Completed ${f16.financialYear} (${f16.assessmentYear}) record based strictly on issued payslips for this financial year.`
                : "Employer Q4 Form 24Q is filed by May 31, 2027, signed Form 16 (Part A & B) is issued by June 15, 2027, and salaried ITR filing runs April 1 – July 31, 2027."}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Form 16 — Part A (Quarterly 24Q)</CardTitle>
            <Badge variant="info">{f16.financialYear}</Badge>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">Quarter</th>
                  <th className="px-4 py-3 text-right">Gross Paid</th>
                  <th className="px-4 py-3 text-right">TDS</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {f16.quarters.map((q) => (
                  <tr key={q.quarter}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0A2540]">{q.quarter}</p>
                      <p className="text-[11px] text-slate-500">
                        {q.periodRange}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#0A2540]">
                      {formatCurrency(q.grossPaidCents)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700">
                      {formatCurrency(q.tdsDeductedCents)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          q.status === "filed"
                            ? "success"
                            : q.status === "in_progress"
                              ? "warning"
                              : "neutral"
                        }
                        className="whitespace-nowrap"
                      >
                        {q.status === "upcoming"
                          ? "Estimate"
                          : formatStatusLabel(q.status)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <CardContent className="border-t border-slate-100 p-4 text-xs text-slate-500">
            Professional Tax (State PT):{" "}
            <span className="font-mono font-medium text-[#0A2540]">
              {formatCurrency(latestPs.professionalTaxCents)}/mo
            </span>{" "}
            · deducted automatically on every payslip.
          </CardContent>
          <div className="border-t border-slate-100 px-4 py-3.5">
            <p className="mb-2.5 text-xs font-medium text-slate-500">
              Monthly TDS Paid ({f16.financialYear})
            </p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {visibleTdsSchedule.map((entry) => (
                <div
                  key={entry.month}
                  className="rounded-lg bg-slate-50 px-2.5 py-2 text-center"
                >
                  <p className="text-[11px] font-medium text-slate-500">
                    {entry.month}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-[#0A2540] tabular-nums">
                    {formatCurrency(entry.amountCents).replace(".00", "")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="min-w-0">
            <CardTitle>EPF Deductions (Per Shared Payslips)</CardTitle>
            <p className="mt-0.5 font-mono text-xs text-slate-500">
              UAN {profile.uanMask} · Member ID {profile.pfMemberId}
            </p>
          </div>
          <Badge variant="success">Shared Only</Badge>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/50 p-5 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500">
              Latest Payslip EPF ({epfSummary.latestPayslipPeriod})
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-[#0A2540]">
              {formatCurrency(epfSummary.latestPayslipEpfCents)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">
              Total Employee EPF ({epfSummary.sharedPayslipCount} Shared
              Payslips)
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-[#0B5FFF]">
              {formatCurrency(epfSummary.employeeSharedEpfCents)}
            </p>
          </div>
        </CardContent>
        <div className="border-b border-slate-100 bg-blue-50/50 px-5 py-2.5 text-xs text-slate-600">
          Displays only Employee EPF amounts printed on issued/shared payslips.
          Unissued cycles, EPFO passbook balances, interest, prior-employer
          transfers, and bank savings are not shown here.
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Period</th>
                <th className="px-5 py-3">Pay Date</th>
                <th className="px-5 py-3 text-right">Basic Wage</th>
                <th className="px-5 py-3 text-right">Employee EPF (12%)</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEpfLedger.map((row) => (
                <tr key={row.period}>
                  <td className="px-5 py-3 font-medium whitespace-nowrap text-[#0A2540]">
                    {row.period}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-slate-600">
                    {row.payDate}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-slate-700">
                    {formatCurrency(row.basicWageCents)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-semibold text-[#0A2540]">
                    {formatCurrency(row.employeeEpfCents)}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    <Badge variant="success">Shared</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {isActiveFy && (
          <Card>
            <CardHeader>
              <CardTitle>ITR Compliance Timeline ({f16.assessmentYear})</CardTitle>
              <Badge variant="warning">Estimate Only</Badge>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0 text-sm">
              {INDIA_ITR_TIMELINE_FY2627.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#0A2540]">{item.label}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {item.date}
                    </p>
                  </div>
                  <Badge
                    variant={item.status === "Active" ? "info" : "warning"}
                    className="shrink-0"
                  >
                    {item.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card className={isActiveFy ? undefined : "lg:col-span-2"}>
          <CardHeader>
            <div className="min-w-0">
              <CardTitle>New Regime Slabs ({f16.financialYear})</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                ₹75,000 standard deduction · Sec 87A rebate up to ₹12L taxable
                (₹0 tax up to ₹12.75L gross)
              </p>
            </div>
            <Badge variant="info">Reference</Badge>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">Net Taxable Income</th>
                  <th className="px-5 py-2.5 text-right">Tax Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {INDIA_NEW_REGIME_SLABS_FY2627.map((slab) => (
                  <tr key={slab.range}>
                    <td className="px-5 py-2.5 text-slate-700 tabular-nums">
                      {slab.range}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono font-medium text-[#0A2540]">
                      {slab.rate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <CardContent className="border-t border-slate-100 bg-blue-50/50 p-3.5 text-xs text-slate-600">
            New Tax Regime estimate on {formatCurrency(f16.annualGrossCents)}{" "}
            gross:{" "}
            <span className="font-mono font-semibold text-[#0A2540]">
              {formatCurrency(statutoryNewRegime.totalTaxCents)}/yr
            </span>{" "}
            incl. 4% cess. Final tax depends on your declared investments.
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>ESI Health Coverage</CardTitle>
          <Badge variant={profile.esiApplicable ? "success" : "neutral"}>
            {profile.esiApplicable ? "Covered" : "Not Needed"}
          </Badge>
        </CardHeader>
        <CardContent className="flex items-start gap-3 p-5 text-sm text-slate-600">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <p className="text-pretty leading-relaxed">
            ESI applies only if monthly gross pay is{" "}
            <span className="font-mono font-medium text-[#0A2540]">
              {formatCurrency(ESI_MONTHLY_WAGE_CEILING_CENTS)}
            </span>{" "}
            or less. Since your monthly gross pay is{" "}
            <span className="font-mono font-medium text-[#0A2540]">
              {formatCurrency(latestPs.grossCents)}
            </span>
            , you do not pay ESI. You are covered by the company Group Health
            Insurance plan instead.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
