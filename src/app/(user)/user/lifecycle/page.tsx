import { notFound } from "next/navigation";
import {
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  FileCheck2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PrintButton } from "@/components/user/print-button";
import { formatCurrency, formatDate, formatStatusLabel } from "@/lib/utils";
import { getSession } from "@/server/auth/session";
import { EMPLOYMENT_ENGAGEMENT_RULES } from "@/server/services/employee-lifecycle";
import { getEmployeePortalData } from "@/server/services/employee-portal";

export const instant = false;

export default async function UserLifecyclePage() {
  const session = await getSession();
  if (!session || session.role !== "user") {
    notFound();
  }

  const portal = getEmployeePortalData(session);

  if (!portal.hasPayrollData || !portal.profile || !portal.fnfPreview) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <div>
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Joining, FnF Settlement &amp; Experience
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Fresh onboarding checklist for {session.name}. FnF settlement and
            experience letters are generated only after joining and payroll
            activation.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BriefcaseBusiness className="h-4 w-4 text-[#0B5FFF]" />
                Employment Timeline
              </CardTitle>
              <Badge variant="warning">Onboarding</Badge>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              {portal.milestones.map((step) => (
                <div key={step.id} className="flex items-start gap-3">
                  {step.status === "completed" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : step.status === "active" ? (
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#0B5FFF]" />
                  ) : (
                    <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#0A2540]">
                        {step.title}
                      </p>
                      <span className="text-xs text-slate-500">
                        {step.dateLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#0B5FFF]" />
                Joining &amp; KYC Checklist
              </CardTitle>
              <Badge variant="warning">
                0/{portal.onboardingChecklist.length} verified
              </Badge>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {portal.onboardingChecklist.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#0A2540]">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {item.category} · Pending submission
                    </p>
                  </div>
                  <Badge variant="warning" className="shrink-0">
                    Pending
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const profile = portal.profile;
  const fnf = portal.fnfPreview;

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Joining, FnF Settlement &amp; Experience
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Your journey from joining to final settlement and experience letter.
          </p>
        </div>
        <PrintButton label="Print Summary" />
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Date of Joining</p>
            <p className="mt-2 font-mono text-xl font-semibold text-[#0A2540]">
              {formatDate(profile.dateOfJoining)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Confirmed {formatDate(profile.confirmationDate)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Current Tenure</p>
            <p className="mt-2 font-mono text-xl font-semibold text-[#0A2540]">
              {portal.tenureDisplay}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Notice period {profile.noticePeriodDays} days
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Gratuity Rule</p>
            <p className="mt-2 font-mono text-xl font-semibold text-[#0A2540]">
              {fnf.gratuityEligible ? "Eligible" : "Pending"}
            </p>
            <p className="mt-1 text-xs text-slate-500">5-year service rule</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Est. FnF Net</p>
            <p className="mt-2 font-mono text-xl font-semibold text-emerald-700">
              {formatCurrency(fnf.netPayableCents)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              After statutory &amp; tax recovery
            </p>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BriefcaseBusiness className="h-4 w-4 text-[#0B5FFF]" />
              Employment Timeline
            </CardTitle>
            <Badge variant="info">Active</Badge>
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            {portal.milestones.map((step) => (
              <div key={step.id} className="flex items-start gap-3">
                {step.status === "completed" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : step.status === "active" ? (
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#0B5FFF]" />
                ) : (
                  <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#0A2540]">
                      {step.title}
                    </p>
                    <span className="text-xs text-slate-500">
                      {step.dateLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-[#0B5FFF]" />
              Joining &amp; KYC Checklist
            </CardTitle>
            <Badge variant="success">
              {portal.onboardingChecklist.length}/
              {portal.onboardingChecklist.length} verified
            </Badge>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {portal.onboardingChecklist.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#0A2540]">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {item.category} · Verified {formatDate(item.verifiedDate)}
                  </p>
                </div>
                <Badge variant="success" className="shrink-0">
                  Verified
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="min-w-0">
            <CardTitle>Final Settlement Estimate</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Estimate only if leaving on {formatDate(fnf.hypotheticalExitDate)}{" "}
              ({fnf.tenureDisplay} service). Final amount is confirmed after
              exit clearance and HR approval.
            </p>
          </div>
          <Badge variant="warning">Estimate Only</Badge>
        </CardHeader>
        <CardContent className="grid gap-6 p-5 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Payables (Earnings)
            </p>
            <div className="divide-y divide-slate-100 rounded-lg bg-slate-50/70 text-sm">
              <div className="flex justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">Final Month Gross Salary</span>
                <span className="font-mono font-medium text-[#0A2540]">
                  {formatCurrency(fnf.earnings.proratedSalaryCents)}
                </span>
              </div>
              <div className="flex justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">
                  Leave Encashment ({fnf.leaveEncashmentDays} EL days)
                </span>
                <span className="font-mono font-medium text-[#0A2540]">
                  {formatCurrency(fnf.earnings.leaveEncashmentCents)}
                </span>
              </div>
              <div className="flex justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">Gratuity (Act of 1972)</span>
                <span className="font-mono text-[#0A2540]">
                  {formatCurrency(fnf.earnings.gratuityCents)}
                </span>
              </div>
              <div className="flex justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">Accrued Bonus</span>
                <span className="font-mono text-[#0A2540]">
                  {formatCurrency(fnf.earnings.bonusAccruedCents)}
                </span>
              </div>
              <div className="flex justify-between gap-3 px-3.5 py-2.5 font-semibold">
                <span className="text-[#0A2540]">Total Payables</span>
                <span className="font-mono text-emerald-700">
                  {formatCurrency(fnf.earnings.totalEarningsCents)}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Recoveries (Deductions)
            </p>
            <div className="divide-y divide-slate-100 rounded-lg bg-slate-50/70 text-sm">
              <div className="flex justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">
                  Notice Shortfall ({fnf.noticeShortfallDays} days)
                </span>
                <span className="font-mono text-slate-700">
                  {formatCurrency(fnf.recoveries.noticeShortfallCents)}
                </span>
              </div>
              <div className="flex justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">Employee EPF</span>
                <span className="font-mono text-slate-700">
                  -{formatCurrency(fnf.recoveries.epfCents)}
                </span>
              </div>
              <div className="flex justify-between gap-3 px-3.5 py-2.5">
                <span className="text-slate-700">Professional Tax &amp; TDS</span>
                <span className="font-mono text-slate-700">
                  -
                  {formatCurrency(
                    fnf.recoveries.professionalTaxCents + fnf.recoveries.tdsCents
                  )}
                </span>
              </div>
              <div className="flex justify-between gap-3 px-3.5 py-2.5 font-semibold">
                <span className="text-[#0A2540]">Total Recoveries</span>
                <span className="font-mono text-rose-700">
                  -{formatCurrency(fnf.recoveries.totalRecoveriesCents)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50 px-4 py-4 md:col-span-2">
            <div>
              <p className="text-xs font-semibold text-[#0A2540]">
                Estimated Net FnF Settlement
              </p>
              <p className="text-[11px] text-slate-600">
                {fnf.gratuityFormulaNote}
              </p>
            </div>
            <p className="font-mono text-2xl font-semibold text-[#0B5FFF]">
              {formatCurrency(fnf.netPayableCents)}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Document Vault</CardTitle>
          <Badge variant="neutral">{portal.documents.length} docs</Badge>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {portal.documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[#0A2540]">
                  {doc.title}
                </p>
                <p className="font-mono text-[11px] text-slate-500">
                  {doc.referenceNo} · {doc.issuedDate}
                </p>
              </div>
              <Badge
                variant={
                  doc.status === "available"
                    ? "success"
                    : doc.status === "provisional"
                      ? "warning"
                      : "neutral"
                }
                className="shrink-0 whitespace-nowrap"
              >
                {formatStatusLabel(doc.status)}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="min-w-0">
            <CardTitle>Job Types &amp; Rules</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              How tax forms, PF, ESI, gratuity, and exit letters differ by job
              type.
            </p>
          </div>
          <Badge variant="info">India Rules</Badge>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left whitespace-nowrap">Type</th>
                <th className="px-4 py-3 text-left whitespace-nowrap">Tax Form</th>
                <th className="px-4 py-3 text-left whitespace-nowrap">EPF</th>
                <th className="px-4 py-3 text-left whitespace-nowrap">ESI</th>
                <th className="px-4 py-3 text-left whitespace-nowrap">Gratuity</th>
                <th className="px-4 py-3 text-left whitespace-nowrap">Exit Document</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {EMPLOYMENT_ENGAGEMENT_RULES.map((rule) => {
                const isCurrent = rule.id === "permanent";
                return (
                  <tr
                    key={rule.id}
                    className={
                      isCurrent ? "bg-blue-50/40" : "hover:bg-slate-50/60"
                    }
                  >
                    <td className="px-4 py-3 font-medium whitespace-nowrap text-[#0A2540]">
                      <div className="flex items-center gap-2">
                        <span>{rule.label}</span>
                        {isCurrent && <Badge variant="info">Current</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                      {rule.taxForm}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {rule.epf}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {rule.esi}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {rule.gratuity}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {rule.exitDocument}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
