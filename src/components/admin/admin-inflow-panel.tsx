"use client";

import { useState } from "react";
import { ArrowDownLeft, Building, Building2, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DIRECT_EMPLOYER_NAME,
  MONEY_SOURCES,
  RECEIVED_TYPES,
  buildReceivedRows,
  matchesDateFilter,
  type DateFilterState,
  type ExtraReceivedItem,
  type MoneySource,
  type ReceivedType,
} from "@/lib/admin-constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { FinanceEntryRecord, OwnerFinancialSummary } from "@/types/domain";

interface AdminInflowPanelProps {
  ownerSummary: OwnerFinancialSummary;
  financeEntries: FinanceEntryRecord[];
  dateFilter?: DateFilterState;
}

export function AdminInflowPanel({
  ownerSummary: s,
  financeEntries,
  dateFilter,
}: AdminInflowPanelProps) {
  const [extraReceived, setExtraReceived] = useState<ExtraReceivedItem[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<ReceivedType>("Website");
  const [newSource, setNewSource] = useState<MoneySource>("Phoenix");
  const [newAmount, setNewAmount] = useState("");
  const [newPending, setNewPending] = useState("");
  const [newDate, setNewDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [sourceFilter, setSourceFilter] = useState<"all" | MoneySource>("all");

  const safeNum = (val: unknown) =>
    typeof val === "number" && Number.isFinite(val) ? val : 0;

  const visibleExtraReceived = dateFilter
    ? extraReceived.filter((r) => matchesDateFilter(r.entryDate, dateFilter))
    : extraReceived;

  const extraTotalCents = visibleExtraReceived.reduce(
    (sum, r) => sum + r.amountCents,
    0
  );
  const totalReceivedCents =
    safeNum(s.companyReceivedCents) +
    safeNum(s.payrollReceivedCents) +
    extraTotalCents;

  const { rows: receivedList } = buildReceivedRows(
    financeEntries,
    visibleExtraReceived
  );
  const filteredReceivedList =
    sourceFilter === "all"
      ? receivedList
      : receivedList.filter((r) => r.source === sourceFilter);
  const filteredReceivedTotalCents = filteredReceivedList.reduce(
    (sum, r) => sum + r.receivedCents,
    0
  );
  const filteredPendingReceivedCents = filteredReceivedList.reduce(
    (sum, r) => sum + r.pendingCents,
    0
  );

  const handleAdd = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newName.trim();
    const parsedRec = Number.parseFloat(newAmount || "0");
    const parsedPend = Number.parseFloat(newPending || "0");
    const recValid = Number.isFinite(parsedRec) && parsedRec >= 0;
    const pendValid = Number.isFinite(parsedPend) && parsedPend >= 0;
    if (!trimmed || !recValid || !pendValid || (parsedRec <= 0 && parsedPend <= 0)) {
      return;
    }
    setExtraReceived((prev) => [
      ...prev,
      {
        id: `in-${Date.now()}`,
        name: trimmed,
        type: newType,
        source: newSource,
        amountCents: Math.round(parsedRec * 100),
        pendingCents: Math.round(parsedPend * 100),
        entryDate: newDate ? `${newDate}T00:00:00.000Z` : undefined,
      },
    ]);
    setNewName("");
    setNewAmount("");
    setNewPending("");
    setNewDate(new Date().toISOString().slice(0, 10));
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-black">
              Total Money Received
            </p>
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg font-semibold text-emerald-700 tabular-nums">
            {formatCurrency(totalReceivedCents)}
          </p>
          <p className="mt-1 text-xs text-black">Phoenix &amp; Payrolls inflows</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
          <p className="text-xs font-medium text-black">Phoenix Inflow</p>
          <p className="mt-2 text-lg font-semibold text-black tabular-nums">
            {formatCurrency(
              safeNum(s.companyReceivedCents) +
                visibleExtraReceived
                  .filter((r) => r.source === "Phoenix")
                  .reduce((sum, r) => sum + r.amountCents, 0)
            )}
          </p>
          <p className="mt-1 text-xs text-black">{DIRECT_EMPLOYER_NAME}</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
          <p className="text-xs font-medium text-black">Payrolls Inflow</p>
          <p className="mt-2 text-lg font-semibold text-black tabular-nums">
            {formatCurrency(
              safeNum(s.payrollReceivedCents) +
                visibleExtraReceived
                  .filter((r) => r.source === "Payrolls")
                  .reduce((sum, r) => sum + r.amountCents, 0)
            )}
          </p>
          <p className="mt-1 text-xs text-black">
            {receivedList.filter((r) => r.source === "Payrolls").length} payroll clients
          </p>
        </div>
      </div>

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
              className="grid gap-2.5 border-t border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_auto_auto_8.5rem_7.5rem_7.5rem_auto]"
            >
              <input
                type="text"
                required
                placeholder="Client or party name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-black placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <select
                aria-label="Received type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as ReceivedType)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-base text-black focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              >
                {RECEIVED_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                aria-label="Received source"
                value={newSource}
                onChange={(e) => setNewSource(e.target.value as MoneySource)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-base text-black focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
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
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-base text-black focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Received (₹)"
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
    </div>
  );
}
