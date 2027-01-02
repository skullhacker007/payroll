"use client";

import { useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { parseApiError } from "@/lib/api-toast";
import { formatCurrency, formatDate } from "@/lib/utils";
import type {
  ClientAccount,
  FinanceEntryRecord,
  FinanceEntryStatus,
  FinanceEntryType,
  FinanceScope,
} from "@/types/domain";

interface AdminFinanceLedgerProps {
  scope: FinanceScope;
  title: string;
  entries: FinanceEntryRecord[];
  clients?: ClientAccount[];
  allowedTypes?: FinanceEntryType[];
  /** Optional multi-scope filter used on Payroll Analysis (phoenix | payroll | all). */
  scopeFilter?: "all" | "phoenix" | "payroll";
  /** When true, payroll scope excludes paid/pending_payable entries in rows, filters, and form. */
  hidePayrollPayouts?: boolean;
  onDataChange: () => Promise<void>;
}

const TYPE_LABELS: Record<FinanceScope, Record<FinanceEntryType, string>> = {
  payroll: {
    received: "Received from Client",
    paid: "Paid to Candidate",
    pending_receivable: "Pending from Payroll",
    pending_payable: "Pending to Candidate",
  },
  company: {
    received: "Revenue Received",
    paid: "Expense Paid",
    pending_receivable: "Pending (To Receive)",
    pending_payable: "Hold Amount (To Pay)",
  },
};

function badgeForType(type: FinanceEntryType) {
  if (type === "received") return "success" as const;
  if (type === "paid") return "info" as const;
  if (type === "pending_receivable") return "warning" as const;
  return "danger" as const;
}

export function AdminFinanceLedger({
  scope,
  title,
  entries,
  clients = [],
  allowedTypes,
  scopeFilter,
  hidePayrollPayouts = false,
  onDataChange,
}: AdminFinanceLedgerProps) {
  const toast = useToast();
  const [typeFilter, setTypeFilter] = useState<"all" | FinanceEntryType>("all");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const effectiveScope: FinanceScope =
    scopeFilter === "phoenix" ? "company" : scope;
  const availableTypes = useMemo<FinanceEntryType[]>(() => {
    const base: FinanceEntryType[] =
      allowedTypes && allowedTypes.length > 0
        ? allowedTypes
        : ["received", "paid", "pending_receivable", "pending_payable"];
    if (hidePayrollPayouts && effectiveScope === "payroll") {
      return base.filter((t) => t === "received" || t === "pending_receivable");
    }
    return base;
  }, [allowedTypes, hidePayrollPayouts, effectiveScope]);

  const defaultEntryType: FinanceEntryType = availableTypes[0] ?? "received";

  const [entryType, setEntryType] = useState<FinanceEntryType>(defaultEntryType);
  const [partyName, setPartyName] = useState("");
  const [clientId, setClientId] = useState("");
  const [amountInr, setAmountInr] = useState("");
  const [entryDate, setEntryDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<FinanceEntryStatus>("open");
  const [description, setDescription] = useState("");

  const labels = TYPE_LABELS[effectiveScope];
  const scopedEntries = useMemo(() => {
    const allowedSet = new Set(availableTypes);
    return entries.filter((e) => {
      if (scopeFilter === "phoenix" && e.scope !== "company") return false;
      if (scopeFilter === "payroll" && e.scope !== "payroll") return false;
      if (!scopeFilter && e.scope !== scope) return false;
      if (hidePayrollPayouts && e.scope === "payroll") {
        if (e.entryType === "paid" || e.entryType === "pending_payable") {
          return false;
        }
      }
      return allowedSet.has(e.entryType);
    });
  }, [entries, scope, scopeFilter, availableTypes, hidePayrollPayouts]);
  const activeTypeFilter =
    typeFilter !== "all" && availableTypes.includes(typeFilter)
      ? typeFilter
      : "all";
  const filteredEntries = useMemo(
    () =>
      activeTypeFilter === "all"
        ? scopedEntries
        : scopedEntries.filter((e) => e.entryType === activeTypeFilter),
    [scopedEntries, activeTypeFilter]
  );

  const activeEntryType: FinanceEntryType = availableTypes.includes(entryType)
    ? entryType
    : defaultEntryType;

  const resetForm = () => {
    setEntryType(defaultEntryType);
    setPartyName("");
    setClientId("");
    setAmountInr("");
    setEntryDate(new Date().toISOString().slice(0, 10));
    setStatus("open");
    setDescription("");
    setShowForm(false);
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountNum = Number(amountInr);
    if (!Number.isFinite(amountNum) || amountNum < 0) {
      toast.error("Invalid amount", "Enter a valid amount in INR.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope: effectiveScope,
          entryType: activeEntryType,
          partyName: partyName.trim(),
          clientId: effectiveScope === "payroll" && clientId ? clientId : null,
          amountCents: Math.round(amountNum * 100),
          entryDate,
          description: description.trim() || null,
          status:
            activeEntryType === "received" || activeEntryType === "paid"
              ? "settled"
              : status,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Could not save entry",
          parseApiError(data, "Please check entry details and try again.")
        );
        return;
      }
      resetForm();
      await onDataChange();
      toast.success("Entry saved", "Updated financial summary.");
    } catch {
      toast.error("Connection error", "Unable to reach finance API.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleSettled(entry: FinanceEntryRecord) {
    setBusyId(entry.id);
    try {
      const nextStatus: FinanceEntryStatus =
        entry.status === "open" ? "settled" : "open";
      const response = await fetch(`/api/admin/finance/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Update failed",
          parseApiError(data, "Unable to update entry status.")
        );
        return;
      }
      await onDataChange();
      toast.success("Status updated", `Marked as ${nextStatus}.`);
    } catch {
      toast.error("Connection error", "Unable to reach finance API.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      const response = await fetch(`/api/admin/finance/${id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Delete failed",
          parseApiError(data, "Unable to delete entry.")
        );
        return;
      }
      await onDataChange();
      toast.success("Entry deleted", "Removed from database.");
    } catch {
      toast.error("Connection error", "Unable to reach finance API.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card className="rounded-2xl border-slate-200/90">
      <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>{title}</CardTitle>
          <Badge variant="neutral">{filteredEntries.length}</Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter entries by type"
            value={activeTypeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as "all" | FinanceEntryType)
            }
            className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-xs"
          >
            <option value="all">All Types</option>
            {availableTypes.map((type) => (
              <option key={type} value={type}>
                {labels[type]}
              </option>
            ))}
          </select>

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
                Add Entry
              </>
            )}
          </button>
        </div>
      </CardHeader>

      {showForm && (
        <div className="border-b border-slate-100 bg-blue-50/30 p-5">
          <form
            onSubmit={handleSubmit}
            className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div className="space-y-1">
              <label
                htmlFor={`${scope}-type`}
                className="text-xs font-medium text-slate-700"
              >
                Entry Type
              </label>
              <select
                id={`${scope}-type`}
                value={activeEntryType}
                onChange={(e) => setEntryType(e.target.value as FinanceEntryType)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
              >
                {availableTypes.map((type) => (
                  <option key={type} value={type}>
                    {labels[type]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`${scope}-party`}
                className="text-xs font-medium text-slate-700"
              >
                Party / Account Name
              </label>
              <input
                id={`${scope}-party`}
                required
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="Client, vendor, or candidate"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`${scope}-amount`}
                className="text-xs font-medium text-slate-700"
              >
                Amount (INR)
              </label>
              <input
                id={`${scope}-amount`}
                type="number"
                min={0}
                step="0.01"
                required
                value={amountInr}
                onChange={(e) => setAmountInr(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
              />
            </div>

            {effectiveScope === "payroll" && clients.length > 0 && (
              <div className="space-y-1">
                <label
                  htmlFor={`${scope}-client`}
                  className="text-xs font-medium text-slate-700"
                >
                  Linked Client (Optional)
                </label>
                <select
                  id={`${scope}-client`}
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="">None</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1">
              <label
                htmlFor={`${scope}-date`}
                className="text-xs font-medium text-slate-700"
              >
                Date
              </label>
              <input
                id={`${scope}-date`}
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
              />
            </div>

            {(activeEntryType === "pending_receivable" ||
              activeEntryType === "pending_payable") && (
              <div className="space-y-1">
                <label
                  htmlFor={`${scope}-status`}
                  className="text-xs font-medium text-slate-700"
                >
                  Status
                </label>
                <select
                  id={`${scope}-status`}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as FinanceEntryStatus)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="open">Open / Pending</option>
                  <option value="settled">Settled</option>
                </select>
              </div>
            )}

            <div className="space-y-1 sm:col-span-2 lg:col-span-3">
              <label
                htmlFor={`${scope}-desc`}
                className="text-xs font-medium text-slate-700"
              >
                Notes (Optional)
              </label>
              <input
                id={`${scope}-desc`}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Invoice reference or short note"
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
                Save Entry
              </button>
            </div>
          </form>
        </div>
      )}

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Party / Details</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No entries recorded yet. Click Add Entry to track real cashflow.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => {
                  const isBusy = busyId === entry.id;
                  const isPendingType =
                    entry.entryType === "pending_receivable" ||
                    entry.entryType === "pending_payable";
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {formatDate(entry.entryDate)}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={badgeForType(entry.entryType)}>
                          {TYPE_LABELS[entry.scope][entry.entryType]}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#0A2540]">
                          {entry.partyName}
                        </p>
                        {(entry.clientName || entry.description) && (
                          <p className="text-xs text-slate-500">
                            {[entry.clientName, entry.description]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#0A2540] tabular-nums">
                        {formatCurrency(entry.amountCents)}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            entry.status === "settled" ? "success" : "warning"
                          }
                        >
                          {entry.status === "settled" ? "Settled" : "Open"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {isPendingType && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleSettled(entry)}
                              title={
                                entry.status === "open"
                                  ? "Mark Settled"
                                  : "Reopen"
                              }
                              aria-label={
                                entry.status === "open"
                                  ? `Mark ${entry.partyName} settled`
                                  : `Reopen ${entry.partyName}`
                              }
                              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-60"
                            >
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(entry.id)}
                            aria-label={`Delete ${entry.partyName}`}
                            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                          >
                            {isBusy ? (
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
