import { notFound } from "next/navigation";
import { FileText, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyPortalCard } from "@/components/user/empty-portal-card";
import { FinancialYearFilter } from "@/components/user/financial-year-filter";
import { PrintButton } from "@/components/user/print-button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getSession } from "@/server/auth/session";
import {
  getAvailableFinancialYears,
  getFinancialYearKeyFromPayslipId,
} from "@/server/services/employee-lifecycle";
import { getEmployeePortalData } from "@/server/services/employee-portal";

export const instant = false;

interface UserPayslipsPageProps {
  searchParams: Promise<{ fy?: string }>;
}

export default async function UserPayslipsPage({
  searchParams,
}: UserPayslipsPageProps) {
  const session = await getSession();
  if (!session || session.role !== "user") {
    notFound();
  }

  const portal = getEmployeePortalData(session);

  if (
    !portal.hasPayrollData ||
    !portal.latestPaidPayslip ||
    !portal.annualCtc ||
    !portal.profile
  ) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <div>
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Payslips &amp; CTC Structure
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Issued monthly payslips and annual CTC will appear here once payroll
            is configured for your account.
          </p>
        </div>
        <EmptyPortalCard
          icon={FileText}
          title="No Payslips Shared Yet"
          description="Only payslips finalized and shared by your employer appear here. Employer benefits (Employer PF, EPS, Gratuity, Insurance) are kept strictly separate from employee deductions."
          actionHref="/user/lifecycle"
          actionLabel="Check Onboarding Status"
        />
      </div>
    );
  }

  const profile = portal.profile;
  const annualCtc = portal.annualCtc;
  const { fy: requestedFy } = await searchParams;
  const fyOptions = getAvailableFinancialYears(profile.dateOfJoining);
  const selectedFy =
    requestedFy === "all"
      ? "all"
      : fyOptions.some((o) => o.key === requestedFy)
        ? (requestedFy as string)
        : "all";
  const selectedFyOption = fyOptions.find((o) => o.key === selectedFy) ?? null;
  const filteredPayslips =
    selectedFy === "all"
      ? portal.payslips
      : portal.payslips.filter(
          (row) =>
            getFinancialYearKeyFromPayslipId(row.id) === selectedFy &&
            (selectedFyOption
              ? row.status === "paid" ||
                selectedFyOption.key === fyOptions[0]?.key
              : true)
        );
  const selectedFyLabel =
    selectedFy === "all" ? "All Years" : (selectedFyOption?.label ?? selectedFy);
  // Latest paid slip scoped strictly to the selected FY (no future/past FY leakage)
  const displayPayslip =
    filteredPayslips.find((row) => row.status === "paid") ??
    (selectedFy === "all" ? portal.latestPaidPayslip : null);
  const filteredHikeHistory =
    selectedFyOption
      ? portal.hikeHistory.filter(
          (item) =>
            item.effectiveDate >= selectedFyOption.startIso &&
            item.effectiveDate <= selectedFyOption.endIso
        )
      : portal.hikeHistory;
  const filteredAnnualGross =
    selectedFyOption
      ? filteredPayslips
          .filter((row) => row.status === "paid")
          .reduce((sum, row) => sum + row.grossCents, 0)
      : annualCtc.annualGrossCents;
  const ps = displayPayslip ?? portal.latestPaidPayslip;

  const earningsRows = [
    { label: "Basic Salary (40%)", amountCents: ps.basicCents },
    { label: "House Rent Allowance (50% of Basic)", amountCents: ps.hraCents },
    { label: "Special Allowance", amountCents: ps.specialAllowanceCents },
    { label: "Performance Bonus", amountCents: ps.bonusCents },
  ];

  const deductionRows = [
    { label: "Employee Provident Fund (12% Basic)", amountCents: ps.epfCents },
    {
      label: "ESI (0.75% — ceiling ₹21,000/mo)",
      amountCents: 0,
      note: "Not Applicable",
    },
    { label: "Professional Tax (State PT)", amountCents: ps.professionalTaxCents },
    { label: "Income Tax (TDS — New Regime)", amountCents: ps.tdsCents },
  ];

  const ctcRows = [
    {
      label: selectedFyOption
        ? `Gross Paid (${selectedFyOption.label})`
        : "Annual Gross Salary (12 × Gross)",
      amountCents: filteredAnnualGross,
    },
    { label: "Employer EPF Contribution (3.67%)", amountCents: annualCtc.employerEpfAnnualCents },
    { label: "Employer EPS Pension (8.33% capped)", amountCents: annualCtc.employerEpsAnnualCents },
    { label: "Gratuity Provision (4.81% of Basic)", amountCents: annualCtc.gratuityProvisionAnnualCents },
    { label: "Group Insurance Premium (Employer)", amountCents: annualCtc.insurancePremiumAnnualCents },
  ];
  const displayCtcTotal =
    selectedFyOption
      ? filteredAnnualGross +
        annualCtc.employerEpfAnnualCents +
        annualCtc.employerEpsAnnualCents +
        annualCtc.gratuityProvisionAnnualCents +
        annualCtc.insurancePremiumAnnualCents
      : annualCtc.totalCtcCents;

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Payslips &amp; CTC Structure
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Your monthly salary, deductions, and yearly pay. Company
            contributions are never taken out of your take-home pay.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-nowrap">
          <FinancialYearFilter
            options={fyOptions.map((o) => ({ key: o.key, label: o.label }))}
            selectedKey={selectedFy}
            includeAll
          />
          <PrintButton label="Print Payslip" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="min-w-0">
              <CardTitle>Latest Paid Slip — {ps.period}</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                {profile.employeeId} · Paid {ps.payDate}
              </p>
            </div>
            <Badge variant="success">Paid</Badge>
          </CardHeader>
          <CardContent className="space-y-5 p-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Earnings
              </p>
              <div className="divide-y divide-slate-100 rounded-lg bg-slate-50/70">
                {earningsRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                  >
                    <span className="min-w-0 text-slate-700">{row.label}</span>
                    <span className="shrink-0 font-mono font-medium text-[#0A2540]">
                      {formatCurrency(row.amountCents)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-semibold">
                  <span className="text-[#0A2540]">Gross Earnings</span>
                  <span className="font-mono text-[#0A2540]">
                    {formatCurrency(ps.grossCents)}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Deductions
              </p>
              <div className="divide-y divide-slate-100 rounded-lg bg-slate-50/70">
                {deductionRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                  >
                    <span className="min-w-0 text-slate-700">{row.label}</span>
                    <span className="shrink-0 font-mono text-slate-700">
                      {row.note ? row.note : `-${formatCurrency(row.amountCents)}`}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-semibold">
                  <span className="text-[#0A2540]">Total Deductions</span>
                  <span className="font-mono text-rose-700">
                    -{formatCurrency(ps.totalDeductionsCents)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3.5">
              <div>
                <p className="text-xs font-medium text-emerald-800">
                  Net Salary Credited
                </p>
                <p className="text-[11px] text-emerald-700">
                  {profile.bankName} · {profile.bankAccountMask}
                </p>
              </div>
              <p className="font-mono text-xl font-semibold text-emerald-800">
                {formatCurrency(ps.netCents)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {selectedFyOption
                ? `Earnings & Benefits (${selectedFyOption.label})`
                : "Annual CTC & Employer Benefits"}
            </CardTitle>
            <Badge variant="info">{selectedFyOption ? selectedFyOption.label : "FY 2026-27"}</Badge>
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            <div className="divide-y divide-slate-100 rounded-lg bg-slate-50/70">
              {ctcRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 px-3.5 py-3 text-sm"
                >
                  <span className="min-w-0 text-slate-700">{row.label}</span>
                  <span className="shrink-0 font-mono font-medium text-[#0A2540]">
                    {formatCurrency(row.amountCents)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50 px-4 py-4">
              <div>
                <p className="text-xs font-medium text-[#0A2540]">
                  Total Annual Cost to Company (CTC)
                </p>
                <p className="text-[11px] text-slate-600">
                  Employer contributions shown separately from net pay
                </p>
              </div>
              <p className="font-mono text-xl font-semibold text-[#0B5FFF]">
                {formatCurrency(displayCtcTotal)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {filteredHikeHistory.length > 0 && (
        <Card>
          <CardHeader>
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#0B5FFF]" />
                Salary Hike History
              </CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                {selectedFyOption
                  ? `Pay revisions effective in ${selectedFyOption.label}.`
                  : "Your pay growth since joining in September 2025."}
              </p>
            </div>
            <Badge variant="success">Active</Badge>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left whitespace-nowrap">Effective Date</th>
                  <th className="px-4 py-3 text-left whitespace-nowrap">Event</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Previous Gross</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">New Gross</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Hike</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHikeHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap text-slate-600 tabular-nums">
                      {formatDate(item.effectiveDate)}
                    </td>
                    <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                      <p className="font-medium text-[#0A2540]">{item.label}</p>
                      <p className="text-xs text-slate-500">{item.note}</p>
                    </td>
                    <td className="px-4 py-3.5 align-middle text-right font-mono whitespace-nowrap text-slate-500 tabular-nums">
                      {item.previousMonthlyGrossCents
                        ? formatCurrency(item.previousMonthlyGrossCents)
                        : "—"}
                    </td>
                    <td className="px-4 py-3.5 align-middle text-right font-mono font-semibold whitespace-nowrap text-[#0A2540] tabular-nums">
                      {formatCurrency(item.newMonthlyGrossCents)}
                    </td>
                    <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                      {item.hikePercent !== null ? (
                        <Badge variant="success">+{item.hikePercent}%</Badge>
                      ) : (
                        <span className="text-xs text-slate-400">Joining</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="min-w-0">
            <CardTitle>Monthly Statement History</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Showing {selectedFyLabel} (since joining {formatDate(profile.dateOfJoining)})
            </p>
          </div>
          <Badge variant="neutral">{filteredPayslips.length} statements</Badge>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left whitespace-nowrap">Pay Period</th>
                <th className="px-4 py-3 text-left whitespace-nowrap">Pay Date</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Gross</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">EPF</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">ESI</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">PT</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">TDS</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Net Pay</th>
                <th className="px-4 py-3 text-center whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayslips.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3.5 align-middle font-medium whitespace-nowrap text-[#0A2540]">
                    {row.period}
                  </td>
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap text-slate-600 tabular-nums">
                    {row.payDate}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono whitespace-nowrap text-[#0A2540] tabular-nums">
                    {formatCurrency(row.grossCents)}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono whitespace-nowrap text-slate-600 tabular-nums">
                    {formatCurrency(row.epfCents)}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono whitespace-nowrap text-slate-400 tabular-nums">
                    {formatCurrency(0)}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono whitespace-nowrap text-slate-600 tabular-nums">
                    {formatCurrency(row.professionalTaxCents)}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono whitespace-nowrap text-slate-600 tabular-nums">
                    {formatCurrency(row.tdsCents)}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right font-mono font-semibold whitespace-nowrap text-emerald-700 tabular-nums">
                    {formatCurrency(row.netCents)}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-center whitespace-nowrap">
                    <Badge
                      variant={row.status === "paid" ? "success" : "warning"}
                    >
                      {row.status === "paid" ? "Paid" : "Estimate"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
