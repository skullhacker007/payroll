"use client";

import {
  Armchair,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Building,
  Building2,
  Clock,
  Hourglass,
  IndianRupee,
  Laptop,
  PiggyBank,
  Receipt,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DIRECT_EMPLOYER_NAME } from "@/lib/admin-constants";
import { formatCurrency } from "@/lib/utils";
import type {
  AdminTabId,
  ClientAccount,
  OwnerFinancialSummary,
  SalaryRangeBucket,
} from "@/types/domain";
import { SalaryRangeChart } from "./salary-range-chart";

interface AdminOwnerOverviewProps {
  ownerSummary: OwnerFinancialSummary;
  salaryRanges: {
    all: SalaryRangeBucket[];
    payroll: SalaryRangeBucket[];
    phoenix: SalaryRangeBucket[];
  };
  clients: ClientAccount[];
  onNavigateTab: (tab: AdminTabId) => void;
}

export function AdminOwnerOverview({
  ownerSummary: s,
  salaryRanges,
  clients,
  onNavigateTab,
}: AdminOwnerOverviewProps) {
  const safeNum = (val: unknown) =>
    typeof val === "number" && Number.isFinite(val) ? val : 0;

  const companyExpenditureCents =
    safeNum(s.companyExpenditureCents) ||
    safeNum(s.companyPaidCents) + safeNum(s.companyHoldPayableCents);
  const totalExpenditureCents =
    safeNum(s.totalExpenditureCents) ||
    companyExpenditureCents +
      safeNum(s.payrollPaidCents) +
      safeNum(s.payrollPendingToCandidateCents);

  const currentAccountBalanceCents =
    typeof s.currentAccountBalanceCents === "number" &&
    Number.isFinite(s.currentAccountBalanceCents)
      ? s.currentAccountBalanceCents
      : safeNum(s.capitalInvestmentCents) +
        safeNum(s.companyReceivedCents) +
        safeNum(s.payrollReceivedCents) -
        safeNum(s.assetPurchaseTotalCents) -
        safeNum(s.companyPaidCents) -
        safeNum(s.payrollPaidCents);

  const primaryAccountCards = [
    {
      label: "Current Account Balance",
      value: formatCurrency(currentAccountBalanceCents),
      sub: "Capital & inflows − outflows",
      icon: Wallet,
      accent:
        currentAccountBalanceCents >= 0
          ? "bg-emerald-50 text-emerald-700"
          : "bg-rose-50 text-rose-700",
      tab: "company" as AdminTabId,
    },
    {
      label: "Total Investment",
      value: formatCurrency(safeNum(s.totalInvestmentCents)),
      sub: `${s.totalAssetsCount} ${s.totalAssetsCount === 1 ? "asset" : "assets"} bought`,
      icon: PiggyBank,
      accent: "bg-indigo-50 text-indigo-700",
      tab: "assets" as AdminTabId,
    },
    {
      label: "Total Expenditure",
      value: formatCurrency(totalExpenditureCents),
      sub: "Salaries, rent & non-return",
      icon: Receipt,
      accent: "bg-rose-50 text-rose-700",
      tab: "company" as AdminTabId,
    },
  ];

  const companyCards = [
    {
      label: "Total Revenue",
      value: formatCurrency(s.companyRevenueCents),
      sub: "Received + pending",
      icon: TrendingUp,
      accent: "bg-blue-50 text-[#0B5FFF]",
      tab: "company" as AdminTabId,
    },
    {
      label: "Total Profit",
      value: formatCurrency(s.companyTotalProfitCents),
      sub: "Revenue − expenditure",
      icon: IndianRupee,
      accent:
        s.companyTotalProfitCents >= 0
          ? "bg-emerald-50 text-emerald-700"
          : "bg-rose-50 text-rose-700",
      tab: "company" as AdminTabId,
    },
    {
      label: "Pending Amount",
      value: formatCurrency(s.companyPendingReceivableCents),
      sub: "To receive",
      icon: ArrowDownLeft,
      accent: "bg-amber-50 text-amber-800",
      tab: "company" as AdminTabId,
    },
    {
      label: "Hold Amount",
      value: formatCurrency(s.companyHoldPayableCents),
      sub: "To pay",
      icon: Hourglass,
      accent: "bg-slate-100 text-[#0A2540]",
      tab: "company" as AdminTabId,
    },
  ];

  const payrollCards = [
    {
      label: "Total Received",
      value: formatCurrency(s.payrollReceivedCents),
      sub: "From clients",
      icon: ArrowDownLeft,
      accent: "bg-emerald-50 text-emerald-700",
      tab: "payroll" as AdminTabId,
    },
    {
      label: "Total Paid",
      value: formatCurrency(s.payrollPaidCents),
      sub: "To candidates",
      icon: ArrowUpRight,
      accent: "bg-blue-50 text-[#0B5FFF]",
      tab: "payroll" as AdminTabId,
    },
    {
      label: "Pending from Payroll",
      value: formatCurrency(s.payrollPendingFromClientCents),
      sub: "To receive",
      icon: Clock,
      accent: "bg-amber-50 text-amber-800",
      tab: "payroll" as AdminTabId,
    },
    {
      label: "Pending to Candidate",
      value: formatCurrency(s.payrollPendingToCandidateCents),
      sub: "To pay",
      icon: Hourglass,
      accent: "bg-rose-50 text-rose-700",
      tab: "payroll" as AdminTabId,
    },
    {
      label: "Payroll Revenue",
      value: formatCurrency(s.payrollRevenueCents),
      sub: `Margin ${formatCurrency(s.payrollNetMarginCents)}`,
      icon: TrendingUp,
      accent: "bg-indigo-50 text-indigo-700",
      tab: "payroll" as AdminTabId,
    },
    {
      label: "Phoenix Employees",
      value: String(s.phoenixEmployeesCount),
      sub: `${formatCurrency(s.phoenixMonthlySalaryCents)}/mo`,
      icon: UserCheck,
      accent: "bg-emerald-50 text-emerald-700",
      tab: "employees" as AdminTabId,
    },
    {
      label: "Payroll Employees",
      value: String(s.payrollEmployeesCount),
      sub: `${formatCurrency(s.payrollMonthlySalaryCents)}/mo`,
      icon: Users,
      accent: "bg-sky-50 text-sky-700",
      tab: "employees" as AdminTabId,
    },
    {
      label: "Clients",
      value: String(s.clientCount),
      sub: `${clients.filter((c) => c.status === "active").length} active`,
      icon: Building2,
      accent: "bg-slate-100 text-[#0A2540]",
      tab: "clients" as AdminTabId,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Section 1: Dot Phoenix Solutions */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 truncate text-lg font-semibold tracking-tight text-[#0A2540]">
            {DIRECT_EMPLOYER_NAME}
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab("company")}
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-3 text-xs font-medium text-[#0A2540] transition-colors hover:bg-slate-200"
          >
            Financials
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-3">
          {primaryAccountCards.map(({ label, value, sub, icon: Icon, accent, tab }) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigateTab(tab)}
              className="rounded-2xl border border-slate-200/90 bg-white p-4 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/40"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-xs font-medium text-slate-500">
                  {label}
                </p>
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${accent}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 truncate text-lg font-semibold tracking-tight text-[#0A2540] tabular-nums xl:text-xl">
                {value}
              </p>
              <p className="mt-1 truncate text-[11px] text-slate-500">{sub}</p>
            </button>
          ))}
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {companyCards.map(({ label, value, sub, icon: Icon, accent, tab }) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigateTab(tab)}
              className="rounded-2xl border border-slate-200/90 bg-white p-4 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/40"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-xs font-medium text-slate-500">
                  {label}
                </p>
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${accent}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 truncate text-lg font-semibold tracking-tight text-[#0A2540] tabular-nums xl:text-xl">
                {value}
              </p>
              <p className="mt-1 truncate text-[11px] text-slate-500">{sub}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Assets Snapshot */}
      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Boxes className="h-4 w-4 shrink-0 text-[#0B5FFF]" aria-hidden="true" />
            <CardTitle>Assets</CardTitle>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("assets")}
            className="shrink-0 text-xs font-medium text-[#0B5FFF] hover:underline"
          >
            View All
          </button>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Laptop className="h-4 w-4 shrink-0 text-[#0B5FFF]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#0A2540]">
                  Computers
                </p>
                <p className="text-[11px] text-slate-500">
                  {s.computersCount} devices
                </p>
              </div>
            </div>
            <span className="shrink-0 font-mono text-xs font-semibold text-[#0A2540] tabular-nums">
              {formatCurrency(s.computersValueCents)}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Armchair className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#0A2540]">
                  Movable Assets
                </p>
                <p className="text-[11px] text-slate-500">
                  {s.movableAssetsCount} items
                </p>
              </div>
            </div>
            <span className="shrink-0 font-mono text-xs font-semibold text-[#0A2540] tabular-nums">
              {formatCurrency(s.movableAssetsValueCents)}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Building className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#0A2540]">
                  Immovable Assets
                </p>
                <p className="text-[11px] text-slate-500">
                  {s.immovableAssetsCount} properties / deposits
                </p>
              </div>
            </div>
            <span className="shrink-0 font-mono text-xs font-semibold text-[#0A2540] tabular-nums">
              {formatCurrency(s.immovableAssetsValueCents)}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-blue-50/70 px-4 py-3">
            <Badge variant="info">{s.totalAssetsCount} total</Badge>
            <span className="font-mono text-xs font-semibold text-[#0A2540] tabular-nums">
              {formatCurrency(s.totalAssetsValueCents)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Payroll Operations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 truncate text-lg font-semibold tracking-tight text-[#0A2540]">
            Payroll Operations
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab("payroll")}
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-3 text-xs font-medium text-[#0A2540] transition-colors hover:bg-slate-200"
          >
            Payroll
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {payrollCards.map(({ label, value, sub, icon: Icon, accent, tab }) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigateTab(tab)}
              className="group rounded-2xl border border-slate-200/90 bg-white p-4 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/40"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-medium text-slate-500">
                  {label}
                </p>
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${accent}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 truncate text-xl font-semibold tracking-tight text-[#0A2540] tabular-nums">
                {value}
              </p>
              <p className="mt-1 truncate text-[11px] text-slate-500">{sub}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Compensation Distribution */}
      <SalaryRangeChart
        all={salaryRanges.all}
        payroll={salaryRanges.payroll}
        phoenix={salaryRanges.phoenix}
        defaultScope="phoenix"
        title="Salary Distribution by Band"
      />
    </div>
  );
}
