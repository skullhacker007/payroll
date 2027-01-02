"use client";

import {
  ArrowRight,
  Boxes,
  BriefcaseBusiness,
  CalendarCheck,
  FileText,
  HeartPulse,
  ReceiptIndianRupee,
  UserCircle,
  Users,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatStatusLabel } from "@/lib/utils";
import type {
  AssetRecord,
  HrTabId,
  LeaveRequestRecord,
  WorkerSummary,
} from "@/types/domain";

interface HrOverviewPanelProps {
  employees: WorkerSummary[];
  assets: AssetRecord[];
  leaveRequests: LeaveRequestRecord[];
  onNavigateTab: (tab: HrTabId) => void;
}

const QUICK_MODULES: {
  tab: HrTabId;
  title: string;
  description: string;
  icon: typeof Users;
}[] = [
  {
    tab: "assets",
    title: "Assets & Maintenance",
    description: "Laptops, equipment, assignments & repairs",
    icon: Boxes,
  },
  {
    tab: "employees",
    title: "Employees List",
    description: "Directory, contacts, salary bands & status",
    icon: Users,
  },
  {
    tab: "payroll",
    title: "Payslips & Hike",
    description: "Monthly gross, TDS, EPF & net pay summary",
    icon: FileText,
  },
  {
    tab: "tax",
    title: "Tax & Form 16",
    description: "Estimated TDS and statutory overview",
    icon: ReceiptIndianRupee,
  },
  {
    tab: "benefits",
    title: "Insurance & Family",
    description: "Active staff benefit & coverage status",
    icon: HeartPulse,
  },
  {
    tab: "leaves",
    title: "Leave & Holidays",
    description: "Review and approve employee leave requests",
    icon: CalendarCheck,
  },
  {
    tab: "lifecycle",
    title: "Joining & Exit",
    description: "Onboarding dates, review status & tenure",
    icon: BriefcaseBusiness,
  },
  {
    tab: "profile",
    title: "Profile & Bank",
    description: "Contact directory and account readiness",
    icon: UserCircle,
  },
];

export function HrOverviewPanel({
  employees,
  assets,
  leaveRequests,
  onNavigateTab,
}: HrOverviewPanelProps) {
  const activeCount = employees.filter((e) => e.status === "active").length;
  const phoenixCount = employees.filter((e) => !e.clientId).length;
  const payrollCount = employees.length - phoenixCount;
  const monthlyPayrollCents = employees.reduce(
    (sum, e) => sum + e.compensationCents,
    0
  );
  const pendingLeaves = leaveRequests.filter((l) => l.status === "pending");
  const inRepairAssets = assets.filter((a) => a.status === "in_repair").length;
  const totalAssetValueCents = assets.reduce(
    (sum, a) => sum + a.currentValueCents,
    0
  );

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateTab("employees")}
          className="rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition hover:border-[#0B5FFF]/50 hover:shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Total Employees</p>
            <Users className="h-4 w-4 text-[#0B5FFF]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#0A2540] tabular-nums">
            {employees.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {phoenixCount} Phoenix · {payrollCount} Payroll · {activeCount} active
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("assets")}
          className="rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition hover:border-[#0B5FFF]/50 hover:shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Company Assets</p>
            <Boxes className="h-4 w-4 text-[#0B5FFF]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#0A2540] tabular-nums">
            {assets.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {formatCurrency(totalAssetValueCents)} current value
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("leaves")}
          className="rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition hover:border-[#0B5FFF]/50 hover:shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Pending Leaves</p>
            <CalendarCheck className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#0A2540] tabular-nums">
            {pendingLeaves.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {leaveRequests.length} total requests
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("payroll")}
          className="rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition hover:border-[#0B5FFF]/50 hover:shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Monthly Gross</p>
            <Wrench className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#0A2540] tabular-nums">
            {formatCurrency(monthlyPayrollCents)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {inRepairAssets} {inRepairAssets === 1 ? "asset" : "assets"} in repair
          </p>
        </button>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_MODULES.map(({ tab, title, description, icon: Icon }) => (
          <button
            key={tab}
            type="button"
            onClick={() => onNavigateTab(tab)}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition hover:border-[#0B5FFF]/50 hover:shadow-xs"
          >
            <div className="min-w-0 space-y-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0B5FFF]">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-[#0A2540]">
                  {title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">{description}</p>
              </div>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0B5FFF]">
              Open
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </button>
        ))}
      </section>

      <Card className="rounded-2xl border-slate-200/80">
        <CardHeader>
          <CardTitle>Pending Leave Requests</CardTitle>
          <button
            type="button"
            onClick={() => onNavigateTab("leaves")}
            className="text-xs font-semibold text-[#0B5FFF] hover:underline"
          >
            View all
          </button>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {pendingLeaves.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">
              All employee leave requests are reviewed.
            </p>
          ) : (
            pendingLeaves.slice(0, 5).map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#0A2540]">
                    {req.workerName}{" "}
                    <span className="font-normal text-slate-500">
                      · {req.department}
                    </span>
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {req.leaveType} · {req.dateRange} ({req.days}{" "}
                    {req.days === 1 ? "day" : "days"})
                  </p>
                </div>
                <Badge variant="warning">{formatStatusLabel(req.status)}</Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
