"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowDownLeft,
  Hourglass,
  IndianRupee,
  Loader2,
  PiggyBank,
  Plus,
  Receipt,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { computeCapitalRollover } from "@/lib/admin-constants";
import { parseApiError } from "@/lib/api-toast";
import { formatCurrency, formatDate, formatStatusLabel } from "@/lib/utils";
import type {
  FinanceEntryRecord,
  InvestmentCategory,
  InvestmentRecord,
  OwnerFinancialSummary,
} from "@/types/domain";
import { AdminFinanceLedger } from "./admin-finance-panel";

interface AdminCompanyPanelProps {
  ownerSummary: OwnerFinancialSummary;
  investments: InvestmentRecord[];
  financeEntries: FinanceEntryRecord[];
  onDataChange: () => Promise<void>;
}

export function AdminCompanyPanel({
  ownerSummary: s,
  investments,
  financeEntries,
  onDataChange,
}: AdminCompanyPanelProps) {
  const toast = useToast();
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<InvestmentCategory>("working_capital");
  const [investorName, setInvestorName] = useState("");
  const [amountInr, setAmountInr] = useState("");
  const [rolloverInr, setRolloverInr] = useState("0");
  const [interestInr, setInterestInr] = useState("0");
  const [extraInvestInr, setExtraInvestInr] = useState("0");
  const [investedDate, setInvestedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState("");

  const resetForm = () => {
    setTitle("");
    setCategory("working_capital");
    setInvestorName("");
    setAmountInr("");
    setInvestedDate(new Date().toISOString().slice(0, 10));
    setNotes("");
    setShowForm(false);
  };

  async function handleAddInvestment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(amountInr);
    if (!Number.isFinite(amount) || amount < 0) {
      toast.error("Invalid amount", "Enter a valid investment amount.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/investments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          category,
          investorName: investorName.trim(),
          amountCents: Math.round(amount * 100),
          investedDate,
          notes: notes.trim() || null,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Could not save investment",
          parseApiError(data, "Please check investment details.")
        );
        return;
      }
      resetForm();
      await onDataChange();
      toast.success("Investment added", "Saved to PostgreSQL.");
    } catch {
      toast.error("Connection error", "Unable to reach investments API.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteInvestment(id: string, invTitle: string) {
    setDeletingId(id);
    try {
      const response = await fetch(`/api/admin/investments/${id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Delete failed",
          parseApiError(data, "Unable to delete investment.")
        );
        return;
      }
      await onDataChange();
      toast.success("Investment removed", `${invTitle} deleted.`);
    } catch {
      toast.error("Connection error", "Unable to reach investments API.");
    } finally {
      setDeletingId(null);
    }
  }

  const safeNum = (val: unknown) =>
    typeof val === "number" && Number.isFinite(val) ? val : 0;

  const totalPendingInCents =
    safeNum(s.companyPendingReceivableCents) +
    safeNum(s.payrollPendingFromClientCents);
  const totalHoldOutCents =
    safeNum(s.companyHoldPayableCents) +
    safeNum(s.payrollPendingToCandidateCents);
  const totalReceivedCents =
    safeNum(s.companyReceivedCents) + safeNum(s.payrollReceivedCents);
  const totalPaidCents =
    safeNum(s.companyPaidCents) + safeNum(s.payrollPaidCents);
  const netCashProfitCents = totalReceivedCents - totalPaidCents;
  const projectedProfitCents =
    totalReceivedCents + totalPendingInCents - (totalPaidCents + totalHoldOutCents);
  const finalAccountBalanceCents =
    safeNum(s.capitalInvestmentCents) + netCashProfitCents;

  const toPositiveCents = (raw: string) => {
    const parsed = Number.parseFloat(raw || "0");
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) : 0;
  };
  const rollover = computeCapitalRollover({
    openingCapitalCents: safeNum(s.capitalInvestmentCents),
    assetInvestedCents: safeNum(s.assetPurchaseTotalCents),
    totalProfitCents: netCashProfitCents,
    allocatedToNextYearCents: toPositiveCents(rolloverInr),
    interestEarnedCents: toPositiveCents(interestInr),
    additionalInvestmentCents: toPositiveCents(extraInvestInr),
  });

  const financialKpis = [
    {
      label: "Capital Amount",
      value: formatCurrency(safeNum(s.capitalInvestmentCents)),
      sub: `${investments.length} capital ${investments.length === 1 ? "entry" : "entries"}`,
      icon: IndianRupee,
      accent: "bg-blue-50 text-[#0B5FFF]",
      featured: false,
    },
    {
      label: "Total Investment",
      value: formatCurrency(safeNum(s.assetPurchaseTotalCents)),
      sub: `${s.totalAssetsCount} ${s.totalAssetsCount === 1 ? "asset" : "assets"} · Current ${formatCurrency(safeNum(s.totalAssetsValueCents))}`,
      icon: PiggyBank,
      accent: "bg-indigo-50 text-indigo-700",
      featured: false,
    },
    {
      label: "Total Received",
      value: formatCurrency(totalReceivedCents),
      sub: `Phoenix ${formatCurrency(safeNum(s.companyReceivedCents))} · Payroll ${formatCurrency(safeNum(s.payrollReceivedCents))}`,
      icon: TrendingUp,
      accent: "bg-emerald-50 text-emerald-700",
      featured: false,
    },
    {
      label: "Pending Amount",
      value: formatCurrency(totalPendingInCents),
      sub: `Phoenix ${formatCurrency(safeNum(s.companyPendingReceivableCents))} · Payroll ${formatCurrency(safeNum(s.payrollPendingFromClientCents))}`,
      icon: ArrowDownLeft,
      accent: "bg-amber-50 text-amber-800",
      featured: false,
    },
    {
      label: "Total Paid",
      value: formatCurrency(totalPaidCents),
      sub: `Phoenix ${formatCurrency(safeNum(s.companyPaidCents))} · Payroll ${formatCurrency(safeNum(s.payrollPaidCents))}`,
      icon: Receipt,
      accent: "bg-rose-50 text-rose-700",
      featured: false,
    },
    {
      label: "Hold Amount",
      value: formatCurrency(totalHoldOutCents),
      sub: `Phoenix ${formatCurrency(safeNum(s.companyHoldPayableCents))} · Payroll ${formatCurrency(safeNum(s.payrollPendingToCandidateCents))}`,
      icon: Hourglass,
      accent: "bg-slate-100 text-[#0A2540]",
      featured: false,
    },
    {
      label: "Net Profit (Cash)",
      value: formatCurrency(netCashProfitCents),
      sub: `With pending/hold: ${formatCurrency(projectedProfitCents)}`,
      icon: IndianRupee,
      accent:
        netCashProfitCents >= 0
          ? "bg-emerald-50 text-emerald-700"
          : "bg-rose-50 text-rose-700",
      featured: false,
    },
    {
      label: "Final Account Balance",
      value: formatCurrency(finalAccountBalanceCents),
      sub: `Capital + received − paid`,
      icon: Wallet,
      accent:
        finalAccountBalanceCents >= 0
          ? "bg-emerald-400/20 text-emerald-300"
          : "bg-rose-400/20 text-rose-300",
      featured: true,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {financialKpis.map(({ label, value, sub, icon: Icon, accent, featured }) => (
          <Card
            key={label}
            className={
              featured
                ? "rounded-2xl border-[#0A2540] bg-[#0A2540] text-white"
                : "rounded-2xl border-slate-200/90"
            }
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-2">
                <p
                  className={
                    featured
                      ? "min-w-0 truncate text-xs font-medium text-slate-300"
                      : "min-w-0 truncate text-xs font-medium text-slate-500"
                  }
                >
                  {label}
                </p>
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${accent}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p
                className={
                  featured
                    ? `mt-2.5 truncate text-xl font-semibold tabular-nums xl:text-2xl ${
                        finalAccountBalanceCents >= 0
                          ? "text-emerald-300"
                          : "text-rose-300"
                      }`
                    : "mt-2.5 truncate text-lg font-semibold text-[#0A2540] tabular-nums xl:text-xl"
                }
              >
                {value}
              </p>
              <p
                className={
                  featured
                    ? "mt-1 truncate text-[11px] text-slate-300"
                    : "mt-1 truncate text-[11px] text-slate-500"
                }
              >
                {sub}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <CardTitle>Capital Rollover &amp; Final Profit</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Remaining capital stays ≥ ₹0; add profit allocation, interest, and new investment for next year.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:shrink-0">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-600">
              <span>From Profit (INR)</span>
              <input
                type="number"
                min={0}
                step="100"
                aria-label="Profit allocated to next year capital in INR"
                value={rolloverInr}
                onChange={(e) => setRolloverInr(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-right text-base font-medium text-[#0A2540] tabular-nums focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:w-28 sm:rounded-lg sm:text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-600">
              <span>Interest (INR)</span>
              <input
                type="number"
                min={0}
                step="100"
                aria-label="Interest added to next year capital in INR"
                value={interestInr}
                onChange={(e) => setInterestInr(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-right text-base font-medium text-[#0A2540] tabular-nums focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:w-28 sm:rounded-lg sm:text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-600">
              <span>New Investment</span>
              <input
                type="number"
                min={0}
                step="100"
                aria-label="Additional investment added to next year capital in INR"
                value={extraInvestInr}
                onChange={(e) => setExtraInvestInr(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-right text-base font-medium text-[#0A2540] tabular-nums focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:w-28 sm:rounded-lg sm:text-sm"
              />
            </label>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="text-xs font-medium text-slate-500">Remaining Capital</p>
            <p className="mt-1.5 text-lg font-semibold text-[#0A2540] tabular-nums">
              {formatCurrency(rollover.remainingCapitalCents)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {rollover.excessFundedCents > 0
                ? `${formatCurrency(rollover.excessFundedCents)} funded from profit`
                : `${formatCurrency(rollover.openingCapitalCents)} − ${formatCurrency(rollover.assetInvestedCents)} assets`}
            </p>
          </div>
          <div className="rounded-xl bg-blue-50/70 p-3.5">
            <p className="text-xs font-medium text-[#0B5FFF]">Additions to Capital</p>
            <p className="mt-1.5 text-lg font-semibold text-[#0B5FFF] tabular-nums">
              {formatCurrency(
                rollover.allocatedToNextYearCents +
                  rollover.interestEarnedCents +
                  rollover.additionalInvestmentCents
              )}
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              Profit + interest + investment
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50/80 p-3.5">
            <p className="text-xs font-medium text-emerald-700">Next Year Opening Capital</p>
            <p className="mt-1.5 text-lg font-semibold text-emerald-800 tabular-nums">
              {formatCurrency(rollover.nextYearOpeningCapitalCents)}
            </p>
            <p className="mt-1 text-[11px] text-emerald-700/80">
              Remaining + additions
            </p>
          </div>
          <div className="rounded-xl bg-[#0A2540] p-3.5 text-white">
            <p className="text-xs font-medium text-slate-300">Final Profit (After Capital)</p>
            <p
              className={`mt-1.5 text-lg font-semibold tabular-nums ${
                rollover.finalProfitCents >= 0 ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {formatCurrency(rollover.finalProfitCents)}
            </p>
            <p className="mt-1 text-[11px] text-slate-300">
              Profit − {formatCurrency(rollover.allocatedToNextYearCents)} capital
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>List of Investments (Capital)</CardTitle>
            <Badge variant="info">{investments.length}</Badge>
            <span className="text-xs font-semibold text-[#0A2540] tabular-nums">
              {formatCurrency(safeNum(s.capitalInvestmentCents))}
            </span>
          </div>
          <button
            type="button"
            onClick={() => (showForm ? resetForm() : setShowForm(true))}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0B5FFF] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#0042C7] sm:min-h-9 sm:rounded-lg"
          >
            {showForm ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Close
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Investment
              </>
            )}
          </button>
        </CardHeader>

        {showForm && (
          <div className="border-b border-slate-100 bg-blue-50/30 p-5">
            <form
              onSubmit={handleAddInvestment}
              className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div className="space-y-1">
                <label htmlFor="inv-title" className="text-xs font-medium text-slate-700">
                  Investment Title
                </label>
                <input
                  id="inv-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Office setup, seed capital..."
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="inv-cat" className="text-xs font-medium text-slate-700">
                  Category
                </label>
                <select
                  id="inv-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as InvestmentCategory)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="equity">Equity</option>
                  <option value="working_capital">Working Capital</option>
                  <option value="infrastructure">Infrastructure</option>
                  <option value="equipment">Equipment</option>
                  <option value="operations">Operations</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="inv-source" className="text-xs font-medium text-slate-700">
                  Investor / Source
                </label>
                <input
                  id="inv-source"
                  required
                  value={investorName}
                  onChange={(e) => setInvestorName(e.target.value)}
                  placeholder="Founder / Bank / Partner"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="inv-amt" className="text-xs font-medium text-slate-700">
                  Amount (INR)
                </label>
                <input
                  id="inv-amt"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={amountInr}
                  onChange={(e) => setAmountInr(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="inv-date" className="text-xs font-medium text-slate-700">
                  Date
                </label>
                <input
                  id="inv-date"
                  type="date"
                  required
                  value={investedDate}
                  onChange={(e) => setInvestedDate(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="inv-notes" className="text-xs font-medium text-slate-700">
                  Notes (Optional)
                </label>
                <input
                  id="inv-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="flex justify-end sm:col-span-2 lg:col-span-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0A2540] px-5 text-sm font-medium text-white hover:bg-[#133557] disabled:opacity-60 sm:min-h-10"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Save Investment
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Investment</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Investor / Source</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {investments.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No investments recorded yet. Add your capital entries above.
                  </td>
                </tr>
              ) : (
                investments.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {formatDate(inv.investedDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0A2540]">{inv.title}</p>
                      {inv.notes && (
                        <p className="text-xs text-slate-500">{inv.notes}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="neutral">
                        {formatStatusLabel(inv.category)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {inv.investorName}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#0A2540] tabular-nums">
                      {formatCurrency(inv.amountCents)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={deletingId === inv.id}
                        onClick={() => handleDeleteInvestment(inv.id, inv.title)}
                        aria-label={`Delete ${inv.title}`}
                        className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                      >
                        {deletingId === inv.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <AdminFinanceLedger
        scope="company"
        title="Cashflow (Revenue, Expenses, Pending & Hold)"
        entries={financeEntries}
        onDataChange={onDataChange}
      />
    </div>
  );
}
