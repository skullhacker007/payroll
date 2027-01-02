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
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DIRECT_EMPLOYER_NAME,
  MONEY_SOURCES,
  RECEIVED_TYPES,
  buildPaidRows,
  buildReceivedRows,
  matchesDateFilter,
  type DateFilterState,
  type ExtraPaidItem,
  type ExtraReceivedItem,
  type MoneySource,
  type PaidCategory,
  type ReceivedType,
} from "@/lib/admin-constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import type {
  AdminTabId,
  FinanceEntryRecord,
  OwnerFinancialSummary,
} from "@/types/domain";

interface AdminOwnerOverviewProps {
  ownerSummary: OwnerFinancialSummary;
  financeEntries: FinanceEntryRecord[];
  dateFilter?: DateFilterState;
  onNavigateTab: (tab: AdminTabId) => void;
}

export function AdminOwnerOverview({
  ownerSummary: s,
  financeEntries,
  dateFilter,
  onNavigateTab,
}: AdminOwnerOverviewProps) {
  const [extraReceived, setExtraReceived] = useState<ExtraReceivedItem[]>([]);
  const [showAddReceived, setShowAddReceived] = useState(false);
  const [newRecName, setNewRecName] = useState("");
  const [newRecType, setNewRecType] = useState<ReceivedType>("Website");
  const [newRecSource, setNewRecSource] = useState<MoneySource>("Phoenix");
  const [newRecAmount, setNewRecAmount] = useState("");
  const [newRecPending, setNewRecPending] = useState("");
  const [newRecDate, setNewRecDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [receivedSourceFilter, setReceivedSourceFilter] = useState<
    "all" | MoneySource
  >("all");

  const [extraPaid, setExtraPaid] = useState<ExtraPaidItem[]>([]);
  const [showAddPaid, setShowAddPaid] = useState(false);
  const [newPaidCategory, setNewPaidCategory] =
    useState<PaidCategory>("Maintenance");
  const [newPaidAmount, setNewPaidAmount] = useState("");
  const [newPaidPending, setNewPaidPending] = useState("");
  const [newPaidDate, setNewPaidDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [paidSourceFilter, setPaidSourceFilter] = useState<"all" | MoneySource>(
    "all"
  );

  const safeNum = (val: unknown) =>
    typeof val === "number" && Number.isFinite(val) ? val : 0;

  const visibleExtraReceived = dateFilter
    ? extraReceived.filter((r) => matchesDateFilter(r.entryDate, dateFilter))
    : extraReceived;
  const visibleExtraPaid = dateFilter
    ? extraPaid.filter((r) => matchesDateFilter(r.entryDate, dateFilter))
    : extraPaid;

  const extraReceivedCents = visibleExtraReceived.reduce(
    (sum, r) => sum + r.amountCents,
    0
  );
  const extraCompanyReceivedCents = visibleExtraReceived
    .filter((r) => r.source === "Phoenix")
    .reduce((sum, r) => sum + r.amountCents, 0);
  const extraPayrollReceivedCents = extraReceivedCents - extraCompanyReceivedCents;
  const extraPaidCents = visibleExtraPaid.reduce((sum, r) => sum + r.amountCents, 0);
  const extraCompanyPaidCents = visibleExtraPaid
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
  const phoenixPendingOutCents = safeNum(s.companyHoldPayableCents);

  const { rows: receivedList } = buildReceivedRows(
    financeEntries,
    visibleExtraReceived
  );
  const filteredReceivedList =
    receivedSourceFilter === "all"
      ? receivedList
      : receivedList.filter((r) => r.source === receivedSourceFilter);
  const filteredReceivedTotalCents = filteredReceivedList.reduce(
    (sum, r) => sum + r.receivedCents,
    0
  );
  const filteredPendingReceivedCents = filteredReceivedList.reduce(
    (sum, r) => sum + r.pendingCents,
    0
  );

  const { rows: paidRows } = buildPaidRows(financeEntries, visibleExtraPaid);

  const paidMeta: Record<PaidCategory, { icon: typeof Wallet; accent: string }> = {
    Payrolls: { icon: Wallet, accent: "bg-blue-50 text-[#0B5FFF]" },
    Assets: { icon: Boxes, accent: "bg-indigo-50 text-indigo-700" },
    Salaries: { icon: Users, accent: "bg-amber-50 text-amber-800" },
    Maintenance: { icon: Wrench, accent: "bg-rose-50 text-rose-700" },
  };
  const paidCategories = paidRows.map((row) => ({
    name: row.category,
    source: row.source,
    amountCents: row.paidCents,
    pendingCents: row.pendingCents,
    latestDate: row.latestDate,
    ...paidMeta[row.category],
  }));
  const filteredPaidCategories =
    paidSourceFilter === "all"
      ? paidCategories
      : paidCategories.filter((c) => c.source === paidSourceFilter);
  const filteredPaidTotalCents = filteredPaidCategories.reduce(
    (sum, c) => sum + c.amountCents,
    0
  );
  const filteredPendingPaidCents = filteredPaidCategories.reduce(
    (sum, c) => sum + c.pendingCents,
    0
  );

  const handleAddReceived = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newRecName.trim();
    const parsedRec = Number.parseFloat(newRecAmount || "0");
    const parsedPend = Number.parseFloat(newRecPending || "0");
    const recValid = Number.isFinite(parsedRec) && parsedRec >= 0;
    const pendValid = Number.isFinite(parsedPend) && parsedPend >= 0;
    if (!trimmed || !recValid || !pendValid || (parsedRec <= 0 && parsedPend <= 0)) {
      return;
    }
    setExtraReceived((prev) => [
      ...prev,
      {
        id: `rec-${Date.now()}`,
        name: trimmed,
        type: newRecType,
        source: newRecSource,
        amountCents: Math.round(parsedRec * 100),
        pendingCents: Math.round(parsedPend * 100),
        entryDate: newRecDate ? `${newRecDate}T00:00:00.000Z` : undefined,
      },
    ]);
    setNewRecName("");
    setNewRecAmount("");
    setNewRecPending("");
    setNewRecDate(new Date().toISOString().slice(0, 10));
    setShowAddReceived(false);
  };

  const handleAddPaid = (event: React.FormEvent) => {
    event.preventDefault();
    const parsedPaid = Number.parseFloat(newPaidAmount || "0");
    const parsedPend = Number.parseFloat(newPaidPending || "0");
    const paidValid = Number.isFinite(parsedPaid) && parsedPaid >= 0;
    const pendValid = Number.isFinite(parsedPend) && parsedPend >= 0;
    if (!paidValid || !pendValid || (parsedPaid <= 0 && parsedPend <= 0)) return;
    setExtraPaid((prev) => [
      ...prev,
      {
        id: `paid-${Date.now()}`,
        category: newPaidCategory,
        amountCents: Math.round(parsedPaid * 100),
        pendingCents: Math.round(parsedPend * 100),
        entryDate: newPaidDate ? `${newPaidDate}T00:00:00.000Z` : undefined,
      },
    ]);
    setNewPaidAmount("");
    setNewPaidPending("");
    setNewPaidDate(new Date().toISOString().slice(0, 10));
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

  type OverviewCard = {
    label: string;
    value: string;
    sub: string;
    icon: typeof Wallet;
    accent: string;
    valueColor: string;
    featured?: boolean;
    secondaryLabel?: string;
    secondaryValue?: string;
  };

  const phoenixCards: OverviewCard[] = [
    {
      label: "Investment",
      value: formatCurrency(phoenixInvestmentCents),
      sub: "Initial capital invested",
      icon: PiggyBank,
      accent: "bg-indigo-50 text-indigo-700",
      valueColor: "text-black",
    },
    {
      label: "Amount Received",
      value: formatCurrency(phoenixAmountReceivedCents),
      secondaryLabel: "Target Amount",
      secondaryValue: formatCurrency(phoenixTargetAmountCents),
      sub: "Received & target",
      icon: ArrowDownLeft,
      accent: "bg-emerald-50 text-emerald-700",
      valueColor: "text-emerald-700",
    },
    {
      label: "Pending In",
      value: formatCurrency(phoenixPendingAmountCents),
      sub: "Target − received",
      icon: Hourglass,
      accent: "bg-amber-50 text-amber-800",
      valueColor: "text-black",
    },
    {
      label: "Pending Out",
      value: formatCurrency(phoenixPendingOutCents),
      sub: "Payables pending",
      icon: Hourglass,
      accent: "bg-rose-50 text-rose-700",
      valueColor: "text-rose-700",
    },
    {
      label: "Expenditure",
      value: formatCurrency(phoenixExpenditureCents),
      sub: "Total amount paid",
      icon: Receipt,
      accent: "bg-rose-50 text-rose-700",
      valueColor: "text-rose-700",
    },
    {
      label: "Current Balance",
      value: formatCurrency(phoenixCurrentBalanceCents),
      sub: "Investment + received − paid",
      icon: Wallet,
      accent:
        phoenixCurrentBalanceCents >= 0
          ? "bg-emerald-400/20 text-emerald-300"
          : "bg-rose-400/20 text-rose-300",
      valueColor:
        phoenixCurrentBalanceCents >= 0 ? "text-emerald-300" : "text-rose-300",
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
  const payrollPaidEntries = financeEntries.filter(
    (e) => e.scope === "payroll" && e.entryType === "paid"
  );
  const payrollExpenditureCents = payrollPaidEntries
    .filter((e) =>
      /contractor|settlement|expenditure|expense|fee|vendor/i.test(
        `${e.partyName} ${e.description ?? ""}`
      )
    )
    .reduce((sum, e) => sum + safeNum(e.amountCents), 0);
  const payrollTotalPaidCents =
    safeNum(s.payrollPaidCents) + extraPayrollPaidCents;
  const payrollCandidatePaymentsCents = Math.max(
    0,
    payrollTotalPaidCents - payrollExpenditureCents
  );
  const payrollPendingOutCents = safeNum(s.payrollPendingToCandidateCents);
  const payrollCurrentBalanceCents =
    payrollAmountReceivedCents - payrollTotalPaidCents;

  const payrollCards: OverviewCard[] = [
    {
      label: "Amount Received",
      value: formatCurrency(payrollAmountReceivedCents),
      secondaryLabel: "Target Amount",
      secondaryValue: formatCurrency(payrollTargetAmountCents),
      sub: "Received & target",
      icon: ArrowDownLeft,
      accent: "bg-emerald-50 text-emerald-700",
      valueColor: "text-emerald-700",
    },
    {
      label: "Pending In",
      value: formatCurrency(payrollPendingAmountCents),
      sub: "Target − received",
      icon: Hourglass,
      accent: "bg-amber-50 text-amber-800",
      valueColor: "text-black",
    },
    {
      label: "Pending Out",
      value: formatCurrency(payrollPendingOutCents),
      sub: "Pending to candidates",
      icon: Hourglass,
      accent: "bg-rose-50 text-rose-700",
      valueColor: "text-rose-700",
    },
    {
      label: "Expenditure",
      value: formatCurrency(payrollExpenditureCents),
      sub: "Paid payroll expenditure",
      icon: Receipt,
      accent: "bg-rose-50 text-rose-700",
      valueColor: "text-rose-700",
    },
    {
      label: "Candidate Payments",
      value: formatCurrency(payrollCandidatePaymentsCents),
      sub: "Total paid to candidates",
      icon: ArrowUpRight,
      accent: "bg-indigo-50 text-indigo-700",
      valueColor: "text-black",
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
            ({
              label,
              value,
              sub,
              icon: Icon,
              accent,
              valueColor,
              featured,
              secondaryLabel,
              secondaryValue,
            }) => (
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

                {secondaryLabel && secondaryValue ? (
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="truncate text-black">{secondaryLabel}</span>
                    <span className="shrink-0 font-semibold text-[#0B5FFF]">
                      {secondaryValue}
                    </span>
                  </div>
                ) : (
                  <p
                    className={`mt-1 truncate text-xs ${
                      featured ? "text-slate-300" : "text-black"
                    }`}
                  >
                    {sub}
                  </p>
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
            ({
              label,
              value,
              sub,
              icon: Icon,
              accent,
              valueColor,
              featured,
              secondaryLabel,
              secondaryValue,
            }) => (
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

                {secondaryLabel && secondaryValue ? (
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="truncate text-black">{secondaryLabel}</span>
                    <span className="shrink-0 font-semibold text-[#0B5FFF]">
                      {secondaryValue}
                    </span>
                  </div>
                ) : (
                  <p
                    className={`mt-1 truncate text-xs ${
                      featured ? "text-slate-300" : "text-black"
                    }`}
                  >
                    {sub}
                  </p>
                )}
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
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter received by source"
              value={receivedSourceFilter}
              onChange={(e) =>
                setReceivedSourceFilter(e.target.value as "all" | MoneySource)
              }
              className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-base font-medium text-[#0A2540] focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-8 sm:rounded-lg sm:text-xs"
            >
              <option value="all">All Sources</option>
              {MONEY_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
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
              className="grid gap-2.5 border-t border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_auto_auto_8.5rem_7.5rem_7.5rem_auto]"
            >
              <input
                type="text"
                required
                placeholder="Client or party name"
                value={newRecName}
                onChange={(e) => setNewRecName(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <select
                aria-label="Received type"
                value={newRecType}
                onChange={(e) => setNewRecType(e.target.value as ReceivedType)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              >
                {RECEIVED_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                aria-label="Received source"
                value={newRecSource}
                onChange={(e) => setNewRecSource(e.target.value as MoneySource)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              >
                {MONEY_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                aria-label="Record date"
                value={newRecDate}
                onChange={(e) => setNewRecDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Received (₹)"
                value={newRecAmount}
                onChange={(e) => setNewRecAmount(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Pending (₹)"
                value={newRecPending}
                onChange={(e) => setNewRecPending(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 sm:col-span-2 sm:min-h-9 sm:rounded-lg lg:col-span-1"
              >
                Save
              </button>
            </form>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-black">
                  <th scope="col" className="px-4 py-2.5">
                    Client
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Type
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Source
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Pending
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Received Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReceivedList.map(({ key, name, type, source, latestDate, receivedCents, pendingCents, isCompany }) => (
                  <tr key={key} className="bg-white">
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
                      <Badge variant="neutral">{type}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge variant={source === "Phoenix" ? "info" : "success"}>
                        {source}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {latestDate ? formatDate(latestDate) : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-amber-800 tabular-nums">
                      {formatCurrency(pendingCents)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-black tabular-nums">
                      {formatCurrency(receivedCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200/80 bg-slate-50/70">
                  <td
                    colSpan={4}
                    className="px-4 py-3 text-sm font-semibold text-black"
                  >
                    Total ({filteredReceivedList.length})
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-amber-800 tabular-nums">
                    {formatCurrency(filteredPendingReceivedCents)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-emerald-700 tabular-nums">
                    {formatCurrency(filteredReceivedTotalCents)}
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
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter paid by source"
              value={paidSourceFilter}
              onChange={(e) =>
                setPaidSourceFilter(e.target.value as "all" | MoneySource)
              }
              className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-base font-medium text-[#0A2540] focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-8 sm:rounded-lg sm:text-xs"
            >
              <option value="all">All Sources</option>
              {MONEY_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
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
              className="grid gap-2.5 border-t border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_9.5rem_8.5rem_8.5rem_auto]"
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
                type="date"
                required
                aria-label="Record date"
                value={newPaidDate}
                onChange={(e) => setNewPaidDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Paid (₹)"
                value={newPaidAmount}
                onChange={(e) => setNewPaidAmount(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Pending (₹)"
                value={newPaidPending}
                onChange={(e) => setNewPaidPending(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-700 sm:col-span-2 sm:min-h-9 sm:rounded-lg lg:col-span-1"
              >
                Save
              </button>
            </form>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-black">
                  <th scope="col" className="px-4 py-2.5">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Source
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Pending
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Paid Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPaidCategories.map(({ name, source, latestDate, amountCents, pendingCents, icon: Icon, accent }) => (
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
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge variant={source === "Phoenix" ? "info" : "success"}>
                        {source}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {latestDate ? formatDate(latestDate) : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-amber-800 tabular-nums">
                      {formatCurrency(pendingCents)}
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
                    colSpan={3}
                    className="px-4 py-3 text-sm font-semibold text-black"
                  >
                    Total ({filteredPaidCategories.length})
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-amber-800 tabular-nums">
                    {formatCurrency(filteredPendingPaidCents)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-rose-700 tabular-nums">
                    {formatCurrency(filteredPaidTotalCents)}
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
