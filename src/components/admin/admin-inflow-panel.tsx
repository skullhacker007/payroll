"use client";

import { useState } from "react";
import { ArrowDownLeft, Building, Building2, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DIRECT_EMPLOYER_NAME } from "@/lib/admin-constants";
import { formatCurrency } from "@/lib/utils";
import type { FinanceEntryRecord, OwnerFinancialSummary } from "@/types/domain";

interface AdminInflowPanelProps {
  ownerSummary: OwnerFinancialSummary;
  financeEntries: FinanceEntryRecord[];
}

export function AdminInflowPanel({
  ownerSummary: s,
  financeEntries,
}: AdminInflowPanelProps) {
  const [extraReceived, setExtraReceived] = useState<
    { id: string; name: string; isCompany: boolean; amountCents: number }[]
  >([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<"client" | "company">("client");
  const [newAmount, setNewAmount] = useState("");

  const safeNum = (val: unknown) =>
    typeof val === "number" && Number.isFinite(val) ? val : 0;

  const extraTotalCents = extraReceived.reduce((sum, r) => sum + r.amountCents, 0);
  const totalReceivedCents =
    safeNum(s.companyReceivedCents) +
    safeNum(s.payrollReceivedCents) +
    extraTotalCents;

  const receivedBySource = new Map<
    string,
    { amountCents: number; isCompany: boolean }
  >();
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

  const handleAdd = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newName.trim();
    const parsed = Number.parseFloat(newAmount);
    if (!trimmed || !Number.isFinite(parsed) || parsed <= 0) return;
    setExtraReceived((prev) => [
      ...prev,
      {
        id: `in-${Date.now()}`,
        name: trimmed,
        isCompany: newType === "company",
        amountCents: Math.round(parsed * 100),
      },
    ]);
    setNewName("");
    setNewAmount("");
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
          <p className="mt-1 text-xs text-black">Company &amp; client inflows</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
          <p className="text-xs font-medium text-black">Company Received</p>
          <p className="mt-2 text-lg font-semibold text-black tabular-nums">
            {formatCurrency(
              safeNum(s.companyReceivedCents) +
                extraReceived
                  .filter((r) => r.isCompany)
                  .reduce((sum, r) => sum + r.amountCents, 0)
            )}
          </p>
          <p className="mt-1 text-xs text-black">{DIRECT_EMPLOYER_NAME}</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
          <p className="text-xs font-medium text-black">Clients Received</p>
          <p className="mt-2 text-lg font-semibold text-black tabular-nums">
            {formatCurrency(
              safeNum(s.payrollReceivedCents) +
                extraReceived
                  .filter((r) => !r.isCompany)
                  .reduce((sum, r) => sum + r.amountCents, 0)
            )}
          </p>
          <p className="mt-1 text-xs text-black">
            {receivedList.filter((r) => !r.isCompany).length} clients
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
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="success" className="tabular-nums">
              {formatCurrency(totalReceivedCents)}
            </Badge>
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
              className="grid gap-2.5 border-t border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-[minmax(0,1fr)_auto_10rem_auto]"
            >
              <input
                type="text"
                required
                placeholder="Client or source name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-black placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <select
                aria-label="Source type"
                value={newType}
                onChange={(e) =>
                  setNewType(e.target.value as "client" | "company")
                }
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-base text-black focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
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
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-black placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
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
                    {formatCurrency(totalReceivedCents)}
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
