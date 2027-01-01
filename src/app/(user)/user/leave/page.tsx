import { notFound } from "next/navigation";
import { CalendarCheck, CheckCircle2, Clock3, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyPortalCard } from "@/components/user/empty-portal-card";
import { formatCurrency } from "@/lib/utils";
import { getSession } from "@/server/auth/session";
import { getEmployeePortalData } from "@/server/services/employee-portal";
import { CURRENT_PERIOD_LABEL } from "@/server/services/mock-data";

export const instant = false;

const UPCOMING_HOLIDAYS = [
  { date: "Jan 1, 2027", name: "New Year's Day", type: "Optional" },
  { date: "Jan 15, 2027", name: "Makara Sankranti / Pongal", type: "Regional" },
  { date: "Jan 26, 2027", name: "Republic Day", type: "National" },
  { date: "Mar 23, 2027", name: "Holi", type: "Festival" },
];

export default async function UserLeavePage() {
  const session = await getSession();
  if (!session || session.role !== "user") {
    notFound();
  }

  const portal = getEmployeePortalData(session);

  if (!portal.hasPayrollData || !portal.profile || !portal.latestPaidPayslip) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <div>
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Leave &amp; Attendance
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Leave balances, effective work days, and Loss of Pay (LOP) synced
            with monthly payroll and FnF encashment.
          </p>
        </div>
        <EmptyPortalCard
          icon={CalendarCheck}
          title="No Leave Policy Assigned Yet"
          description="Once your onboarding is completed and a leave policy is assigned, your Earned, Sick, and Casual leave balances plus monthly attendance/LOP days will appear here."
          actionHref="/user/lifecycle"
          actionLabel="View Onboarding Checklist"
        />
      </div>
    );
  }

  const profile = portal.profile;
  const totalAvailable =
    profile.earnedLeaveBalanceDays +
    profile.sickLeaveBalanceDays +
    profile.casualLeaveBalanceDays;
  const encashmentPerDay = Math.round(portal.latestPaidPayslip.basicCents / 30);

  const cards = [
    {
      label: "Earned Leave (EL)",
      value: `${profile.earnedLeaveBalanceDays} days`,
      detail: "Encashable on FnF exit",
      icon: CalendarCheck,
    },
    {
      label: "Sick Leave (SL)",
      value: `${profile.sickLeaveBalanceDays} days`,
      detail: "Resets every calendar year",
      icon: Clock3,
    },
    {
      label: "Casual Leave (CL)",
      value: `${profile.casualLeaveBalanceDays} days`,
      detail: "Non-encashable",
      icon: Sun,
    },
    {
      label: "Total Available",
      value: `${totalAvailable} days`,
      detail: "0 LOP in latest cycle",
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
          Leave &amp; Attendance
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-500">
          Your leave days, days worked, unpaid leave (LOP), and holidays for{" "}
          {CURRENT_PERIOD_LABEL}.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, detail, icon: Icon }) => (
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
            <CardTitle>Latest Cycle Attendance Summary</CardTitle>
            <Badge variant="success">0 LOP</Badge>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 text-sm">
            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
              <span className="text-slate-600">Pay Period</span>
              <span className="font-medium text-[#0A2540]">
                {portal.latestPaidPayslip.period}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
              <span className="text-slate-600">Effective Work Days</span>
              <span className="font-mono font-medium text-[#0A2540]">31 / 31</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
              <span className="text-slate-600">Unpaid Leave (LOP) Days</span>
              <span className="font-mono font-medium text-emerald-700">0</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
              <span className="text-slate-600">EL Encashment Rate</span>
              <span className="font-mono font-medium text-[#0A2540]">
                {formatCurrency(encashmentPerDay)} / day
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
              <span className="text-slate-600">Est. EL Value (FnF)</span>
              <span className="font-mono font-semibold text-[#0B5FFF]">
                {formatCurrency(
                  encashmentPerDay * profile.earnedLeaveBalanceDays
                )}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Holidays</CardTitle>
            <Badge variant="warning">Tentative</Badge>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 text-sm">
            {UPCOMING_HOLIDAYS.map((holiday) => (
              <div
                key={holiday.date}
                className="flex items-center justify-between gap-3 px-5 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#0A2540]">
                    {holiday.name}
                  </p>
                  <p className="text-xs text-slate-500">{holiday.date}</p>
                </div>
                <Badge variant="neutral" className="shrink-0">
                  {holiday.type}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
