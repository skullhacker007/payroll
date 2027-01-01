"use client";

import { Fragment, useState } from "react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Building,
  Building2,
  Equal,
  Hourglass,
  IndianRupee,
  Minus,
  PiggyBank,
  Plus,
  Receipt,
  TrendingUp,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DIRECT_EMPLOYER_NAME } from "@/lib/admin-constants";
import { formatCurrency } from "@/lib/utils";
import type {
  AdminTabId,
  FinanceEntryRecord,
  OwnerFinancialSummary,
} from "@/types/domain";

interface AdminOwnerOverviewProps {
  ownerSummary: OwnerFinancialSummary;
  financeEntries: FinanceEntryRecord[];
  onNavigateTab: (tab: AdminTabId) => void;
}

export function AdminOwnerOverview({
  ownerSummary: s,
  financeEntries,
  onNavigateTab,
}: AdminOwnerOverviewProps) {
  const [extraReceived, setExtraReceived] = useState<
    { id: string; name: string; isCompany: boolean; amountCents: number }[]
  >([]);
  const [showAddReceived, setShowAddReceived] = useState(false);
  const [newRecName, setNewRecName] = useState("");
  const [newRecType, setNewRecType] = useState<"client" | "company">("client");
  const [newRecAmount, setNewRecAmount] = useState("");

  const [extraPaid, setExtraPaid] = useState<
    {
      id: string;
      category: "Payrolls" | "Assets" | "Salaries" | "Maintenance";
      label: string;
      amountCents: number;
    }[]
  >([]);
  const [showAddPaid, setShowAddPaid] = useState(false);
  const [newPaidCategory, setNewPaidCategory] = useState<
    "Payrolls" | "Assets" | "Salaries" | "Maintenance"
  >("Maintenance");
  const [newPaidAmount, setNewPaidAmount] = useState("");

  const safeNum = (val: unknown) =>
    typeof val === "number" && Number.isFinite(val) ? val : 0;

  const extraReceivedCents = extraReceived.reduce((sum, r) => sum + r.amountCents, 0);
  const extraCompanyReceivedCents = extraReceived
    .filter((r) => r.isCompany)
    .reduce((sum, r) => sum + r.amountCents, 0);
  const extraPayrollReceivedCents = extraReceivedCents - extraCompanyReceivedCents;
  const extraPaidCents = extraPaid.reduce((sum, r) => sum + r.amountCents, 0);
  const extraCompanyPaidCents = extraPaid
    .filter((r) => r.category !== "Payrolls")
    .reduce((sum, r) => sum + r.amountCents, 0);
  const extraPayrollPaidCents = extraPaidCents - extraCompanyPaidCents;

  const capitalAmountCents = safeNum(s.capitalInvestmentCents);
  const totalMoneyPaidCents =
    safeNum(s.companyPaidCents) + safeNum(s.payrollPaidCents) + extraPaidCents;
  const totalMoneyReceivedCents =
    safeNum(s.companyReceivedCents) +
    safeNum(s.payrollReceivedCents) +
    extraReceivedCents;

  // Dot Phoenix Solutions cards
  const phoenixInvestmentCents = capitalAmountCents;
  const phoenixAmountReceivedCents =
    safeNum(s.companyReceivedCents) + extraCompanyReceivedCents;
  const phoenixTargetAmountCents =
    phoenixAmountReceivedCents + safeNum(s.companyPendingReceivableCents);
  const phoenixPendingAmountCents =
    phoenixTargetAmountCents - phoenixAmountReceivedCents;
  const phoenixExpenditureCents =
    safeNum(s.companyPaidCents) + extraCompanyPaidCents;
  const phoenixCurrentBalanceCents =
    phoenixInvestmentCents + phoenixAmountReceivedCents - phoenixExpenditureCents;
  const phoenixProfitCents = phoenixAmountReceivedCents - phoenixExpenditureCents;
  const isPhoenixProfit = phoenixProfitCents >= 0;
  const phoenixProfitPct =
    phoenixAmountReceivedCents > 0
      ? Math.round((phoenixProfitCents / phoenixAmountReceivedCents) * 100)
      : 0;
  const phoenixStrokeColor = isPhoenixProfit ? "#34D399" : "#FB7185";
  const phoenixScaleMax = Math.max(
    phoenixAmountReceivedCents,
    Math.abs(phoenixProfitCents),
    1
  );
  const phoenixScaleMin = Math.min(0, phoenixProfitCents);
  const phoenixToY = (val: number) => {
    const span = Math.max(phoenixScaleMax - phoenixScaleMin, 1);
    return Math.round((1 - (val - phoenixScaleMin) / span) * 20 + 4);
  };
  const pyZero = phoenixToY(0);
  const pyRec = phoenixToY(phoenixAmountReceivedCents);
  const pyProfit = phoenixToY(phoenixProfitCents);
  const phoenixLinePath = `M 4 ${pyZero} C 38 ${pyZero}, 52 ${pyRec}, 84 ${pyRec} C 114 ${pyRec}, 126 ${pyProfit}, 154 ${pyProfit}`;
  const phoenixAreaPath = `${phoenixLinePath} L 154 28 L 4 28 Z`;

  const receivedBySource = new Map<string, { amountCents: number; isCompany: boolean }>();
  receivedBySource.set(DIRECT_EMPLOYER_NAME, { amountCents: 0, isCompany: true });
  for (const entry of financeEntries) {
    if (entry.entryType !== "received") continue;
    const isCompany = entry.scope === "company" || !entry.clientId;
    const label = isCompany
      ? DIRECT_EMPLOYER_NAME
      : (entry.clientName ?? entry.partyName);
    const existing = receivedBySource.get(label);
    receivedBySource.set(label, {
      amountCents: (existing?.amountCents ?? 0) + safeNum(entry.amountCents),
      isCompany,
    });
  }
  for (const item of extraReceived) {
    const existing = receivedBySource.get(item.name);
    receivedBySource.set(item.name, {
      amountCents: (existing?.amountCents ?? 0) + item.amountCents,
      isCompany: item.isCompany || Boolean(existing?.isCompany),
    });
  }
  const receivedList = Array.from(receivedBySource.entries())
    .map(([name, info]) => ({
      name,
      amountCents: info.amountCents,
      isCompany: info.isCompany,
    }))
    .sort((a, b) => b.amountCents - a.amountCents);

  const paidByCategory = new Map<
    "Payrolls" | "Assets" | "Salaries" | "Maintenance",
    number
  >([
    ["Payrolls", 0],
    ["Assets", 0],
    ["Salaries", 0],
    ["Maintenance", 0],
  ]);
  for (const entry of financeEntries) {
    if (entry.entryType !== "paid") continue;
    const text = `${entry.partyName} ${entry.description ?? ""}`;
    let cat: "Payrolls" | "Assets" | "Salaries" | "Maintenance" = "Salaries";
    if (entry.scope === "payroll") {
      cat = "Payrolls";
    } else if (/asset|laptop|hardware|furniture/i.test(text)) {
      cat = "Assets";
    } else if (/maint|rent|utilit|repair/i.test(text)) {
      cat = "Maintenance";
    }
    paidByCategory.set(
      cat,
      (paidByCategory.get(cat) ?? 0) + safeNum(entry.amountCents)
    );
  }
  for (const item of extraPaid) {
    paidByCategory.set(
      item.category,
      (paidByCategory.get(item.category) ?? 0) + item.amountCents
    );
  }
  const paidCategories: {
    name: "Payrolls" | "Assets" | "Salaries" | "Maintenance";
    amountCents: number;
    icon: typeof Wallet;
    accent: string;
  }[] = [
    {
      name: "Payrolls",
      amountCents: paidByCategory.get("Payrolls") ?? 0,
      icon: Wallet,
      accent: "bg-blue-50 text-[#0B5FFF]",
    },
    {
      name: "Assets",
      amountCents: paidByCategory.get("Assets") ?? 0,
      icon: Boxes,
      accent: "bg-indigo-50 text-indigo-700",
    },
    {
      name: "Salaries",
      amountCents: paidByCategory.get("Salaries") ?? 0,
      icon: Users,
      accent: "bg-amber-50 text-amber-800",
    },
    {
      name: "Maintenance",
      amountCents: paidByCategory.get("Maintenance") ?? 0,
      icon: Wrench,
      accent: "bg-rose-50 text-rose-700",
    },
  ];

  const handleAddReceived = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newRecName.trim();
    const parsed = Number.parseFloat(newRecAmount);
    if (!trimmed || !Number.isFinite(parsed) || parsed <= 0) return;
    setExtraReceived((prev) => [
      ...prev,
      {
        id: `rec-${Date.now()}`,
        name: trimmed,
        isCompany: newRecType === "company",
        amountCents: Math.round(parsed * 100),
      },
    ]);
    setNewRecName("");
    setNewRecAmount("");
    setShowAddReceived(false);
  };

  const handleAddPaid = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = Number.parseFloat(newPaidAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    setExtraPaid((prev) => [
      ...prev,
      {
        id: `paid-${Date.now()}`,
        category: newPaidCategory,
        label: newPaidCategory,
        amountCents: Math.round(parsed * 100),
      },
    ]);
    setNewPaidAmount("");
    setShowAddPaid(false);
  };
  const currentAccountBalanceCents =
    capitalAmountCents + totalMoneyReceivedCents - totalMoneyPaidCents;
  const netProfitLossCents = currentAccountBalanceCents - capitalAmountCents;
  const isProfit = netProfitLossCents >= 0;
  const profitLossPct =
    capitalAmountCents > 0
      ? Math.round((netProfitLossCents / capitalAmountCents) * 100)
      : 0;
  const barScaleMax = Math.max(
    capitalAmountCents,
    capitalAmountCents + totalMoneyReceivedCents,
    Math.abs(currentAccountBalanceCents),
    1
  );
  const toY = (val: number) => {
    const min = Math.min(0, currentAccountBalanceCents);
    const span = Math.max(barScaleMax - min, 1);
    const ratio = (val - min) / span;
    return Math.round((1 - ratio) * 20 + 4);
  };
  const y0 = toY(capitalAmountCents);
  const y1 = toY(capitalAmountCents + totalMoneyReceivedCents);
  const y2 = toY(currentAccountBalanceCents);
  const linePath = `M 4 ${y0} C 38 ${y0}, 52 ${y1}, 84 ${y1} C 114 ${y1}, 126 ${y2}, 154 ${y2}`;
  const areaPath = `${linePath} L 154 28 L 4 28 Z`;
  const strokeColor = isProfit ? "#34D399" : "#FB7185";

  const topSeriesCards = [
    {
      label: "Capital Amount",
      value: formatCurrency(capitalAmountCents),
      sub: "Total capital added",
      icon: IndianRupee,
      accent: "bg-blue-50 text-[#0B5FFF]",
      valueColor: "text-[#0B5FFF]",
      featured: false,
      operator: Plus,
      operatorLabel: "plus",
    },
    {
      label: "Total Money Received",
      value: formatCurrency(totalMoneyReceivedCents),
      sub: "Company & payroll received",
      icon: ArrowDownLeft,
      accent: "bg-emerald-50 text-emerald-700",
      valueColor: "text-emerald-700",
      featured: false,
      operator: Minus,
      operatorLabel: "minus",
    },
    {
      label: "Total Money Paid",
      value: formatCurrency(totalMoneyPaidCents),
      sub: "Company & payroll paid",
      icon: ArrowUpRight,
      accent: "bg-rose-50 text-rose-700",
      valueColor: "text-rose-700",
      featured: false,
      operator: Equal,
      operatorLabel: "equals",
    },
    {
      label: "Current Balance",
      value: formatCurrency(currentAccountBalanceCents),
      sub: "Available balance",
      icon: Wallet,
      accent:
        currentAccountBalanceCents >= 0
          ? "bg-emerald-400/20 text-emerald-300"
          : "bg-rose-400/20 text-rose-300",
      valueColor: isProfit ? "text-emerald-300" : "text-rose-300",
      featured: true,
      operator: null,
      operatorLabel: "",
    },
  ];

  const phoenixCards = [
    {
      label: "Investment",
      value: formatCurrency(phoenixInvestmentCents),
      sub: "Initial capital invested",
      icon: PiggyBank,
      accent: "bg-indigo-50 text-indigo-700",
      valueColor: "text-black",
      featured: false,
    },
    {
      label: "Target Amount",
      value: formatCurrency(phoenixTargetAmountCents),
      sub: "Total target amount",
      icon: TrendingUp,
      accent: "bg-blue-50 text-[#0B5FFF]",
      valueColor: "text-[#0B5FFF]",
      featured: false,
    },
    {
      label: "Amount Received",
      value: formatCurrency(phoenixAmountReceivedCents),
      sub: "Total money received",
      icon: ArrowDownLeft,
      accent: "bg-emerald-50 text-emerald-700",
      valueColor: "text-emerald-700",
      featured: false,
    },
    {
      label: "Pending Amount",
      value: formatCurrency(phoenixPendingAmountCents),
      sub: "Target − received",
      icon: Hourglass,
      accent: "bg-amber-50 text-amber-800",
      valueColor: "text-black",
      featured: false,
    },
    {
      label: "Expenditure",
      value: formatCurrency(phoenixExpenditureCents),
      sub: "Total amount paid",
      icon: Receipt,
      accent: "bg-rose-50 text-rose-700",
      valueColor: "text-rose-700",
      featured: false,
    },
    {
      label: "Current Balance",
      value: formatCurrency(phoenixCurrentBalanceCents),
      sub: "Investment + received − paid",
      icon: Wallet,
      accent: isPhoenixProfit
        ? "bg-emerald-400/20 text-emerald-300"
        : "bg-rose-400/20 text-rose-300",
      valueColor: isPhoenixProfit ? "text-emerald-300" : "text-rose-300",
      featured: true,
    },
  ];

  // Payroll Operations cards (separate from Dot Phoenix Solutions)
  const payrollAmountReceivedCents =
    safeNum(s.payrollReceivedCents) + extraPayrollReceivedCents;
  const payrollTargetAmountCents =
    payrollAmountReceivedCents + safeNum(s.payrollPendingFromClientCents);
  const payrollPendingAmountCents =
    payrollTargetAmountCents - payrollAmountReceivedCents;
  const payrollExpenditureCents = safeNum(s.payrollPendingToCandidateCents);
  const payrollCandidatePaymentsCents =
    safeNum(s.payrollPaidCents) + extraPayrollPaidCents;
  const payrollTotalPaidCents =
    payrollCandidatePaymentsCents + payrollExpenditureCents;
  const payrollCurrentBalanceCents =
    payrollAmountReceivedCents - payrollTotalPaidCents;

  const payrollCards = [
    {
      label: "Target Amount",
      value: formatCurrency(payrollTargetAmountCents),
      sub: "Total target amount",
      icon: TrendingUp,
      accent: "bg-blue-50 text-[#0B5FFF]",
      valueColor: "text-[#0B5FFF]",
      featured: false,
    },
    {
      label: "Amount Received",
      value: formatCurrency(payrollAmountReceivedCents),
      sub: "Total money received",
      icon: ArrowDownLeft,
      accent: "bg-emerald-50 text-emerald-700",
      valueColor: "text-emerald-700",
      featured: false,
    },
    {
      label: "Pending Amount",
      value: formatCurrency(payrollPendingAmountCents),
      sub: "Target − received",
      icon: Hourglass,
      accent: "bg-amber-50 text-amber-800",
      valueColor: "text-black",
      featured: false,
    },
    {
      label: "Expenditure",
      value: formatCurrency(payrollExpenditureCents),
      sub: "Pending / other payroll expenses",
      icon: Receipt,
      accent: "bg-rose-50 text-rose-700",
      valueColor: "text-rose-700",
      featured: false,
    },
    {
      label: "Candidate Payments",
      value: formatCurrency(payrollCandidatePaymentsCents),
      sub: "Total paid to candidates",
      icon: ArrowUpRight,
      accent: "bg-indigo-50 text-indigo-700",
      valueColor: "text-black",
      featured: false,
    },
    {
      label: "Current Balance",
      value: formatCurrency(payrollCurrentBalanceCents),
      sub: "Received − total paid",
      icon: Wallet,
      accent:
        payrollCurrentBalanceCents >= 0
          ? "bg-emerald-400/20 text-emerald-300"
          : "bg-rose-400/20 text-rose-300",
      valueColor:
        payrollCurrentBalanceCents >= 0 ? "text-emerald-300" : "text-rose-300",
      featured: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top 4-Card Summary Series */}
      <section aria-label="Key overview metrics" className="@container">
        <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] xl:items-stretch xl:gap-2">
          {topSeriesCards.map(
            ({
              label,
              value,
              sub,
              icon: Icon,
              accent,
              valueColor,
              featured,
              operator: OperatorIcon,
              operatorLabel,
            }) => (
              <Fragment key={label}>
                <div
                  className={
                    featured
                      ? "flex h-full min-w-0 flex-col justify-between rounded-2xl bg-[#0A2540] p-4 text-white"
                      : "flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4"
                  }
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`min-w-0 truncate text-xs font-medium ${
                          featured ? "text-white" : "text-black"
                        }`}
                      >
                        {label}
                      </p>
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${accent}`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                    <p
                      className={`mt-2 whitespace-nowrap text-lg font-semibold tabular-nums ${valueColor}`}
                    >
                      {value}
                    </p>
                  </div>

                  {featured ? (
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs font-medium tabular-nums">
                        <span className="truncate text-slate-300">
                          {isProfit ? "Profit" : "Loss"}
                        </span>
                        <span
                          className={`shrink-0 whitespace-nowrap ${
                            isProfit ? "text-emerald-300" : "text-rose-300"
                          }`}
                        >
                          {netProfitLossCents > 0 ? "+" : ""}
                          {formatCurrency(netProfitLossCents)}
                          {capitalAmountCents > 0
                            ? ` (${profitLossPct > 0 ? "+" : ""}${profitLossPct}%)`
                            : ""}
                        </span>
                      </div>
                      <svg
                        viewBox="0 0 160 28"
                        className="block h-7 w-full"
                        preserveAspectRatio="none"
                        role="img"
                        aria-label={`${isProfit ? "Profit" : "Loss"} trend of ${formatCurrency(Math.abs(netProfitLossCents))} compared to capital`}
                      >
                        <defs>
                          <linearGradient
                            id="balance-trend-fill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor={strokeColor}
                              stopOpacity="0.3"
                            />
                            <stop
                              offset="100%"
                              stopColor={strokeColor}
                              stopOpacity="0"
                            />
                          </linearGradient>
                        </defs>
                        {capitalAmountCents > 0 ? (
                          <line
                            x1="4"
                            y1={y0}
                            x2="154"
                            y2={y0}
                            stroke="rgba(255,255,255,0.28)"
                            strokeWidth="1"
                            strokeDasharray="3 3"
                          />
                        ) : null}
                        <path d={areaPath} fill="url(#balance-trend-fill)" />
                        <path
                          d={linePath}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <circle
                          cx="154"
                          cy={y2}
                          r="2.8"
                          fill={strokeColor}
                        />
                      </svg>
                    </div>
                  ) : (
                    <p className="mt-1.5 truncate text-xs text-black">
                      {sub}
                    </p>
                  )}
                </div>

                {OperatorIcon ? (
                  <div className="flex items-center justify-center sm:hidden xl:flex">
                    <span
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200/80 text-[#0A2540]"
                      aria-label={operatorLabel}
                    >
                      <OperatorIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                ) : null}
              </Fragment>
            )
          )}
        </div>
      </section>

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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {phoenixCards.map(
            ({ label, value, sub, icon: Icon, accent, valueColor, featured }) => (
              <div
                key={label}
                className={
                  featured
                    ? "flex h-full min-w-0 flex-col justify-between rounded-2xl bg-[#0A2540] p-4 text-white"
                    : "flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4"
                }
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`min-w-0 truncate text-xs font-medium ${
                        featured ? "text-white" : "text-black"
                      }`}
                    >
                      {label}
                    </p>
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${accent}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                  <p
                    className={`mt-2 truncate text-lg font-semibold tabular-nums ${valueColor}`}
                  >
                    {value}
                  </p>
                </div>

                {featured ? (
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-medium tabular-nums">
                      <span className="truncate text-slate-300">
                        {isPhoenixProfit ? "Profit" : "Loss"}
                      </span>
                      <span
                        className={`shrink-0 whitespace-nowrap ${
                          isPhoenixProfit ? "text-emerald-300" : "text-rose-300"
                        }`}
                      >
                        {phoenixProfitCents > 0 ? "+" : ""}
                        {formatCurrency(phoenixProfitCents)}
                        {phoenixAmountReceivedCents > 0
                          ? ` (${phoenixProfitPct > 0 ? "+" : ""}${phoenixProfitPct}%)`
                          : ""}
                      </span>
                    </div>
                    <svg
                      viewBox="0 0 160 28"
                      className="block h-7 w-full"
                      preserveAspectRatio="none"
                      role="img"
                      aria-label={`${isPhoenixProfit ? "Profit" : "Loss"} trend of ${formatCurrency(Math.abs(phoenixProfitCents))} calculated as amount received minus expenditure`}
                    >
                      <defs>
                        <linearGradient
                          id="phoenix-profit-fill"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor={phoenixStrokeColor}
                            stopOpacity="0.3"
                          />
                          <stop
                            offset="100%"
                            stopColor={phoenixStrokeColor}
                            stopOpacity="0"
                          />
                        </linearGradient>
                      </defs>
                      <line
                        x1="4"
                        y1={pyZero}
                        x2="154"
                        y2={pyZero}
                        stroke="rgba(255,255,255,0.28)"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                      <path
                        d={phoenixAreaPath}
                        fill="url(#phoenix-profit-fill)"
                      />
                      <path
                        d={phoenixLinePath}
                        fill="none"
                        stroke={phoenixStrokeColor}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx="154"
                        cy={pyProfit}
                        r="2.8"
                        fill={phoenixStrokeColor}
                      />
                    </svg>
                  </div>
                ) : (
                  <p className="mt-1 truncate text-xs text-black">{sub}</p>
                )}
              </div>
            )
          )}
        </div>
      </section>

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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {payrollCards.map(
            ({ label, value, sub, icon: Icon, accent, valueColor, featured }) => (
              <div
                key={label}
                className={
                  featured
                    ? "flex h-full min-w-0 flex-col justify-between rounded-2xl bg-[#0A2540] p-4 text-white"
                    : "flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4"
                }
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`min-w-0 truncate text-xs font-medium ${
                        featured ? "text-white" : "text-black"
                      }`}
                    >
                      {label}
                    </p>
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${accent}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                  <p
                    className={`mt-2 truncate text-lg font-semibold tabular-nums ${valueColor}`}
                  >
                    {value}
                  </p>
                </div>
                <p
                  className={`mt-1 truncate text-xs ${
                    featured ? "text-slate-300" : "text-black"
                  }`}
                >
                  {sub}
                </p>
              </div>
            )
          )}
        </div>
      </section>

      {/* Total Money Received Table */}
      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <ArrowDownLeft
              className="h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <CardTitle className="truncate">Total Money Received</CardTitle>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="success" className="tabular-nums">
              {formatCurrency(totalMoneyReceivedCents)}
            </Badge>
            <button
              type="button"
              onClick={() => setShowAddReceived((prev) => !prev)}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[#0A2540] px-3 text-xs font-medium text-white transition-colors hover:bg-[#133558] sm:min-h-8 sm:rounded-lg"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {showAddReceived ? (
            <form
              onSubmit={handleAddReceived}
              className="grid gap-2.5 border-t border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-[minmax(0,1fr)_auto_10rem_auto]"
            >
              <input
                type="text"
                required
                placeholder="Client or source name"
                value={newRecName}
                onChange={(e) => setNewRecName(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <select
                aria-label="Source type"
                value={newRecType}
                onChange={(e) =>
                  setNewRecType(e.target.value as "client" | "company")
                }
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              >
                <option value="client">Client</option>
                <option value="company">Company</option>
              </select>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                placeholder="Amount (₹)"
                value={newRecAmount}
                onChange={(e) => setNewRecAmount(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 sm:min-h-9 sm:rounded-lg"
              >
                Save
              </button>
            </form>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[320px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-black">
                  <th scope="col" className="px-4 py-2.5">
                    Client / Source
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Type
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {receivedList.map(({ name, amountCents, isCompany }) => (
                  <tr key={name} className="bg-white">
                    <td className="px-4 py-3 font-medium text-black">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                            isCompany
                              ? "bg-blue-50 text-[#0B5FFF]"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {isCompany ? (
                            <Building className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </span>
                        <span className="min-w-0 truncate">{name}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge variant={isCompany ? "info" : "neutral"}>
                        {isCompany ? "Company" : "Client"}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-black tabular-nums">
                      {formatCurrency(amountCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200/80 bg-slate-50/70">
                  <td
                    colSpan={2}
                    className="px-4 py-3 text-sm font-semibold text-black"
                  >
                    Total ({receivedList.length})
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-emerald-700 tabular-nums">
                    {formatCurrency(totalMoneyReceivedCents)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Total Money Paid Table */}
      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-rose-700"
              aria-hidden="true"
            />
            <CardTitle className="truncate">Total Money Paid</CardTitle>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="danger" className="tabular-nums">
              {formatCurrency(totalMoneyPaidCents)}
            </Badge>
            <button
              type="button"
              onClick={() => setShowAddPaid((prev) => !prev)}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[#0A2540] px-3 text-xs font-medium text-white transition-colors hover:bg-[#133558] sm:min-h-8 sm:rounded-lg"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {showAddPaid ? (
            <form
              onSubmit={handleAddPaid}
              className="grid gap-2.5 border-t border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-[minmax(0,1fr)_12rem_auto]"
            >
              <select
                aria-label="Expense category"
                value={newPaidCategory}
                onChange={(e) =>
                  setNewPaidCategory(
                    e.target.value as
                      | "Payrolls"
                      | "Assets"
                      | "Salaries"
                      | "Maintenance"
                  )
                }
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              >
                <option value="Payrolls">Payrolls</option>
                <option value="Assets">Assets</option>
                <option value="Salaries">Salaries</option>
                <option value="Maintenance">Maintenance</option>
              </select>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                placeholder="Amount (₹)"
                value={newPaidAmount}
                onChange={(e) => setNewPaidAmount(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-700 sm:min-h-9 sm:rounded-lg"
              >
                Save
              </button>
            </form>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[320px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-black">
                  <th scope="col" className="px-4 py-2.5">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paidCategories.map(({ name, amountCents, icon: Icon, accent }) => (
                  <tr key={name} className="bg-white">
                    <td className="px-4 py-3 font-medium text-black">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${accent}`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 truncate">{name}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-black tabular-nums">
                      {formatCurrency(amountCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200/80 bg-slate-50/70">
                  <td className="px-4 py-3 text-sm font-semibold text-black">
                    Total ({paidCategories.length})
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-rose-700 tabular-nums">
                    {formatCurrency(totalMoneyPaidCents)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
