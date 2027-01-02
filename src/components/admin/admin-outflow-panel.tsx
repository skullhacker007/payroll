"use client";

import { useState } from "react";
import { ArrowUpRight, Boxes, Plus, Users, Wallet, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  MONEY_SOURCES,
  buildPaidRows,
  matchesDateFilter,
  type DateFilterState,
  type ExtraPaidItem,
  type MoneySource,
  type PaidCategory,
} from "@/lib/admin-constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import type {
  FinanceEntryRecord,
  OwnerFinancialSummary,
  SalaryRangeBucket,
} from "@/types/domain";
import { SalaryRangeChart } from "./salary-range-chart";

interface AdminOutflowPanelProps {
  ownerSummary: OwnerFinancialSummary;
  financeEntries: FinanceEntryRecord[];
  salaryRanges: {
    all: SalaryRangeBucket[];
    payroll: SalaryRangeBucket[];
    phoenix: SalaryRangeBucket[];
  };
  dateFilter?: DateFilterState;
}

export function AdminOutflowPanel({
  financeEntries,
  salaryRanges,
  dateFilter,
}: AdminOutflowPanelProps) {
  const [extraPaid, setExtraPaid] = useState<ExtraPaidItem[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newCategory, setNewCategory] = useState<PaidCategory>("Maintenance");
  const [newAmount, setNewAmount] = useState("");
  const [newPending, setNewPending] = useState("");
  const [newDate, setNewDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [sourceFilter, setSourceFilter] = useState<"all" | MoneySource>("all");

  const visibleExtraPaid = dateFilter
    ? extraPaid.filter((r) => matchesDateFilter(r.entryDate, dateFilter))
    : extraPaid;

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
    sourceFilter === "all"
      ? paidCategories
      : paidCategories.filter((c) => c.source === sourceFilter);
  const filteredPaidTotalCents = filteredPaidCategories.reduce(
    (sum, c) => sum + c.amountCents,
    0
  );
  const filteredPendingPaidCents = filteredPaidCategories.reduce(
    (sum, c) => sum + c.pendingCents,
    0
  );

  const handleAdd = (event: React.FormEvent) => {
    event.preventDefault();
    const parsedPaid = Number.parseFloat(newAmount || "0");
    const parsedPend = Number.parseFloat(newPending || "0");
    const paidValid = Number.isFinite(parsedPaid) && parsedPaid >= 0;
    const pendValid = Number.isFinite(parsedPend) && parsedPend >= 0;
    if (!paidValid || !pendValid || (parsedPaid <= 0 && parsedPend <= 0)) return;
    setExtraPaid((prev) => [
      ...prev,
      {
        id: `out-${Date.now()}`,
        category: newCategory,
        amountCents: Math.round(parsedPaid * 100),
        pendingCents: Math.round(parsedPend * 100),
        entryDate: newDate ? `${newDate}T00:00:00.000Z` : undefined,
      },
    ]);
    setNewAmount("");
    setNewPending("");
    setNewDate(new Date().toISOString().slice(0, 10));
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {paidCategories.map(({ name, amountCents, icon: Icon, accent }) => (
          <div
            key={name}
            className="rounded-2xl border border-slate-200/90 bg-white p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-medium text-black">{name}</p>
              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${accent}`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 truncate text-lg font-semibold text-black tabular-nums">
              {formatCurrency(amountCents)}
            </p>
            <p className="mt-1 text-xs text-black">Outflow category</p>
          </div>
        ))}
      </div>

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
              value={sourceFilter}
              onChange={(e) =>
                setSourceFilter(e.target.value as "all" | MoneySource)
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
              onClick={() => setShowAdd((prev) => !prev)}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[#0A2540] px-3 text-xs font-medium text-white transition-colors hover:bg-[#133558] sm:min-h-8 sm:rounded-lg"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {showAdd ? (
            <form
              onSubmit={handleAdd}
              className="grid gap-2.5 border-t border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_9.5rem_8.5rem_8.5rem_auto]"
            >
              <select
                aria-label="Expense category"
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as PaidCategory)
                }
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-base text-black focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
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
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-base text-black focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Paid (₹)"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-black placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Pending (₹)"
                value={newPending}
                onChange={(e) => setNewPending(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-black placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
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
