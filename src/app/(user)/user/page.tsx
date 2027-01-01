import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyPortalCard } from "@/components/user/empty-portal-card";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getSession } from "@/server/auth/session";
import { getEmployeePortalData } from "@/server/services/employee-portal";
import { CURRENT_PERIOD_LABEL } from "@/server/services/mock-data";

export const instant = false;

export default async function UserDashboardPage() {
  const session = await getSession();
  if (!session || session.role !== "user") {
    notFound();
  }

  const portal = getEmployeePortalData(session);

  if (!portal.hasPayrollData || !portal.latestPaidPayslip || !portal.annualCtc || !portal.epfSummary || !portal.fnfPreview || !portal.profile) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Welcome, {session.name}
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Your account starts from scratch. No dummy salary, bank, PAN, UAN,
            family, or payslip data has been pre-filled.
          </p>
        </div>

        <EmptyPortalCard
          icon={BriefcaseBusiness}
          title="Complete Onboarding to Activate Payroll"
          description="Once HR completes your KYC verification, links your bank account, and runs your first payroll cycle, your issued payslips, Form 16, EPF deductions, insurance, and settlement records will appear here automatically."
          actionHref="/user/lifecycle"
          actionLabel="View Onboarding Checklist"
        />

        <Card>
          <CardHeader>
            <CardTitle>Onboarding Progress</CardTitle>
            <Badge variant="warning">Pending Setup</Badge>
          </CardHeader>
          <CardContent className="space-y-3 p-5">
            {portal.milestones.map((step) => (
              <div key={step.id} className="flex items-start gap-3">
                {step.status === "completed" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : step.status === "active" ? (
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#0B5FFF]" />
                ) : (
                  <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0A2540]">
                    {step.title}
                  </p>
                  <p className="text-xs text-slate-500">{step.description}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  const ps = portal.latestPaidPayslip;

  const stats = [
    {
      label: "Present Net Pay",
      value: formatCurrency(ps.netCents),
      detail: `Paid ${ps.payDate}`,
      icon: Wallet,
    },
    {
      label: "Total Received",
      value: formatCurrency(portal.totalReceived?.totalNetReceivedCents ?? 0),
      detail: `${portal.totalReceived?.paidCount ?? 0} shared payslips`,
      icon: CheckCircle2,
    },
    {
      label: "Extra Cuttings",
      value: formatCurrency(portal.totalReceived?.totalExtraCuttingCents ?? 0),
      detail: `TDS ${formatCurrency(ps.tdsCents).replace(".00", "")} · PF ${formatCurrency(ps.epfCents).replace(".00", "")}`,
      icon: FileText,
    },
    {
      label: "Next Pay Date",
      value: portal.payslips[0].payDate,
      detail: `Est. · ${CURRENT_PERIOD_LABEL}`,
      icon: CalendarDays,
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Employee Portal
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Everything about your job in one place — salary, tax, insurance,
            leave, final settlement, and experience letter.
          </p>
        </div>
        <Link
          href="/user/payslips"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0B5FFF] px-4 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#0042C7]"
        >
          View Payslips
          <ArrowRight className="h-4 w-4" />
        </Link>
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
              <p className="mt-2 truncate font-mono text-xl font-semibold tracking-tight text-[#0A2540] @xs:text-2xl">
                {value}
              </p>
              <p className="mt-1 truncate text-xs text-slate-500">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Recent Payslips</CardTitle>
          <Link
            href="/user/payslips"
            className="text-xs font-medium whitespace-nowrap text-[#0B5FFF] hover:underline"
          >
            View all {portal.payslips.length} statements
          </Link>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {portal.payslips.slice(0, 4).map((row) => (
            <div
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#0A2540]">
                  {row.period}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {row.status === "paid" ? "Paid" : "Estimated"} {row.payDate} ·
                  Gross {formatCurrency(row.grossCents)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-semibold text-[#0A2540] tabular-nums">
                  {formatCurrency(row.netCents)}
                </span>
                <Badge
                  variant={row.status === "paid" ? "success" : "warning"}
                  className="whitespace-nowrap"
                >
                  {row.status === "paid" ? "Paid" : "Estimate"}
                </Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {portal.form16 && (
          <Card>
            <CardHeader>
              <CardTitle>Tax &amp; ITR ({portal.form16.financialYear})</CardTitle>
              <Link
                href="/user/tax"
                className="text-xs font-medium whitespace-nowrap text-[#0B5FFF] hover:underline"
              >
                Details
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0 text-sm">
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="text-slate-600">Tax Regime</span>
                <span className="font-medium text-[#0A2540]">
                  {portal.form16.regime === "new" ? "New Regime" : "Old Regime"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="text-slate-600">TDS Deducted YTD</span>
                <span className="font-mono font-medium text-emerald-700 tabular-nums">
                  {formatCurrency(portal.form16.tdsDeductedYtdCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="text-slate-600">Total Annual Tax (Est.)</span>
                <span className="font-mono font-medium text-[#0A2540] tabular-nums">
                  {formatCurrency(portal.form16.annualTaxProjectedCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="text-slate-600">ITR Filing Window (Est.)</span>
                <span className="font-medium text-[#0A2540] tabular-nums">
                  Apr 1 – Jul 31, 2027
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="text-slate-600">ESI Health Coverage</span>
                <Badge variant={portal.profile.esiApplicable ? "success" : "neutral"}>
                  {portal.profile.esiApplicable ? "Covered" : "Not Needed"}
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Insurance &amp; Family</CardTitle>
            <Link
              href="/user/benefits"
              className="text-xs font-medium whitespace-nowrap text-[#0B5FFF] hover:underline"
            >
              Details
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 text-sm">
            {portal.insurancePolicies[0] && (
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="text-slate-600">Health Cover (GMC)</span>
                <span className="font-mono font-medium text-[#0A2540] tabular-nums">
                  {formatCurrency(portal.insurancePolicies[0].sumInsuredCents)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Coverage Ends</span>
              <span className="font-medium text-[#0A2540]">
                Last working day
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Family Members</span>
              <span className="font-medium text-[#0A2540]">
                {portal.familyMembers.length} covered
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Blood Group</span>
              <Badge variant="danger">{portal.profile.bloodGroup}</Badge>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Emergency Contact</span>
              <span className="font-medium text-[#0A2540]">
                {portal.profile.emergencyContactName}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Leave &amp; Attendance</CardTitle>
            <Link
              href="/user/leave"
              className="text-xs font-medium whitespace-nowrap text-[#0B5FFF] hover:underline"
            >
              Details
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 text-sm">
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Earned Leave (EL)</span>
              <span className="font-mono font-medium text-[#0A2540] tabular-nums">
                {portal.profile.earnedLeaveBalanceDays} days
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Sick Leave (SL)</span>
              <span className="font-mono font-medium text-[#0A2540] tabular-nums">
                {portal.profile.sickLeaveBalanceDays} days
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Casual Leave (CL)</span>
              <span className="font-mono font-medium text-[#0A2540] tabular-nums">
                {portal.profile.casualLeaveBalanceDays} days
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Unpaid Leave (LOP)</span>
              <span className="font-mono font-medium text-emerald-700 tabular-nums">
                0 days
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Total Available</span>
              <span className="font-mono font-semibold text-[#0B5FFF] tabular-nums">
                {portal.profile.earnedLeaveBalanceDays +
                  portal.profile.sickLeaveBalanceDays +
                  portal.profile.casualLeaveBalanceDays}{" "}
                days
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Job &amp; Bank Summary</CardTitle>
            <Link
              href="/user/profile"
              className="text-xs font-medium whitespace-nowrap text-[#0B5FFF] hover:underline"
            >
              Details
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 text-sm">
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Employee ID</span>
              <span className="font-mono font-medium text-[#0A2540]">
                {portal.profile.employeeId}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Job Type</span>
              <span className="font-medium text-[#0A2540]">
                {portal.profile.employmentType}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Date of Joining</span>
              <span className="font-medium text-[#0A2540] tabular-nums">
                {formatDate(portal.profile.dateOfJoining)} ({portal.tenureDisplay})
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Salary Bank Account</span>
              <span className="font-mono font-medium text-[#0A2540]">
                {portal.profile.bankAccountMask}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-slate-600">Final Settlement (Est.)</span>
              <span className="font-mono font-medium text-[#0A2540] tabular-nums">
                {formatCurrency(portal.fnfPreview.netPayableCents)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
