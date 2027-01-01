"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Calculator,
  CalendarClock,
  Check,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { useToast } from "@/components/ui/toast";
import {
  DIRECT_EMPLOYER_NAME,
  estimateMonthlyPayrollLine,
} from "@/lib/admin-constants";
import { parseApiError } from "@/lib/api-toast";
import { formatCurrency, formatDate, formatStatusLabel } from "@/lib/utils";
import type { AdminApprovalItem } from "@/server/services/admin-dashboard";
import type {
  ClientAccount,
  LedgerEntryView,
  PayrollRunSummary,
  StatutoryDeadline,
  WorkerSummary,
} from "@/types/domain";

interface AdminPayrollPanelProps {
  periodLabel: string;
  payrollRuns: PayrollRunSummary[];
  ledgerEntries: LedgerEntryView[];
  statutoryDeadlines: StatutoryDeadline[];
  employees: WorkerSummary[];
  clients?: ClientAccount[];
  approvals?: AdminApprovalItem[];
  debitTotalCents: number;
  creditTotalCents: number;
  busyApprovalId?: string | null;
  onApprovalDecision?: (
    approvalId: string,
    decision: "approved" | "rejected"
  ) => void;
}

export function AdminPayrollPanel({
  periodLabel,
  payrollRuns,
  ledgerEntries,
  statutoryDeadlines,
  employees,
  clients = [],
  approvals = [],
  debitTotalCents,
  creditTotalCents,
  busyApprovalId = null,
  onApprovalDecision,
}: AdminPayrollPanelProps) {
  const toast = useToast();
  const [calculating, setCalculating] = useState(false);
  const [verifiedAt, setVerifiedAt] = useState<string | null>(null);
  const [scope, setScope] = useState<string>("all");
  const [payoutPage, setPayoutPage] = useState(1);
  const PAGE_SIZE = 8;

  const balanced = debitTotalCents === creditTotalCents;

  const directEmployees = useMemo(
    () => employees.filter((e) => !e.clientId),
    [employees]
  );

  const clientsWithStaff = useMemo(
    () =>
      clients
        .map((c) => ({
          ...c,
          staffCount: employees.filter((e) => e.clientId === c.id).length,
        }))
        .filter((c) => c.staffCount > 0),
    [clients, employees]
  );

  const scopedEmployees = useMemo(() => {
    if (scope === "all") return employees;
    if (scope === "direct") return directEmployees;
    return employees.filter((e) => e.clientId === scope);
  }, [directEmployees, employees, scope]);

  const pagedEmployees = useMemo(() => {
    const start = (payoutPage - 1) * PAGE_SIZE;
    return scopedEmployees.slice(start, start + PAGE_SIZE);
  }, [payoutPage, scopedEmployees]);

  const scopedTotals = useMemo(() => {
    return scopedEmployees.reduce(
      (acc, emp) => {
        const line = estimateMonthlyPayrollLine(emp.compensationCents);
        acc.gross += line.grossCents;
        acc.tds += line.tdsCents;
        acc.statutory += line.statutoryCents;
        acc.net += line.netCents;
        return acc;
      },
      { gross: 0, tds: 0, statutory: 0, net: 0 }
    );
  }, [scopedEmployees]);

  const selectedClientName = useMemo(() => {
    if (scope === "all" || scope === "direct") return null;
    return clients.find((c) => c.id === scope)?.name ?? null;
  }, [clients, scope]);

  const scopedApprovals = useMemo(() => {
    if (scope === "all") return approvals;
    if (scope === "direct") {
      return approvals.filter((a) => a.action === "hr_approve_direct_payroll");
    }
    if (selectedClientName) {
      return approvals.filter(
        (a) => a.action === `hr_approve_client:${selectedClientName}`
      );
    }
    return approvals;
  }, [approvals, scope, selectedClientName]);

  const allScopedApproved =
    scopedApprovals.length > 0 &&
    scopedApprovals.every((a) => a.status === "approved");

  const scopeLabel =
    scope === "all"
      ? `All Payroll (${DIRECT_EMPLOYER_NAME} + Clients)`
      : scope === "direct"
        ? DIRECT_EMPLOYER_NAME
        : selectedClientName ?? "Client Payroll";

  async function handleRecalculate() {
    setCalculating(true);
    try {
      const response = await fetch("/api/payroll/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          periodLabel: `${periodLabel} — ${scopeLabel}`,
          currency: "INR",
          lines: scopedEmployees.map((emp) => {
            const line = estimateMonthlyPayrollLine(emp.compensationCents);
            return {
              workerId: emp.id,
              workerName: emp.name,
              workerType: "human",
              grossCents: line.grossCents,
              taxRateBps: line.taxRateBps,
              deductionsCents: line.statutoryCents,
            };
          }),
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Calculation failed",
          parseApiError(data, "Could not verify payroll calculations.")
        );
        return;
      }

      setVerifiedAt(new Date().toLocaleTimeString("en-IN"));
      toast.success(
        "Payroll verified",
        `${scopeLabel} balanced (${formatCurrency(data.netTotalCents)} net).`
      );
    } catch {
      toast.error("Connection error", "Unable to reach payroll engine.");
    } finally {
      setCalculating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Scope Dropdown */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h2 className="text-lg font-semibold text-[#0A2540]">
            Payroll Runs — {DIRECT_EMPLOYER_NAME} &amp; Clients
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Select {DIRECT_EMPLOYER_NAME} or a Client account. HR approval is
            required before payment release.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <label
              htmlFor="payroll-scope"
              className="text-xs font-medium text-slate-500 whitespace-nowrap"
            >
              Payroll Group
            </label>
            <select
              id="payroll-scope"
              value={scope}
              onChange={(e) => {
                setScope(e.target.value);
                setPayoutPage(1);
              }}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-base font-medium text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:h-10 sm:min-w-64 sm:text-sm"
            >
              <option value="all">
                All Payroll — {DIRECT_EMPLOYER_NAME} + Clients ({employees.length})
              </option>
              <option value="direct">
                {DIRECT_EMPLOYER_NAME} ({directEmployees.length})
              </option>
              {clientsWithStaff.map((client) => (
                <option key={client.id} value={client.id}>
                  Client: {client.name} ({client.staffCount})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleRecalculate}
            disabled={calculating || scopedEmployees.length === 0}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B5FFF] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0042C7] disabled:opacity-60 sm:min-h-10"
          >
            {calculating ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Calculator className="h-4 w-4" aria-hidden="true" />
            )}
            {calculating ? "Verifying..." : "Verify Calculations"}
          </button>
        </div>
      </div>

      {verifiedAt && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {scopeLabel} verified at {verifiedAt}. Double-entry debits equal
            credits.
          </span>
        </div>
      )}

      {/* Selected Scope Summary KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">Employees</p>
              {scope === "direct" ? (
                <Users className="h-4 w-4 text-[#0B5FFF]" aria-hidden="true" />
              ) : (
                <Building2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              )}
            </div>
            <p className="mt-2 text-2xl font-semibold text-[#0A2540] tabular-nums">
              {scopedEmployees.length}
            </p>
            <p className="mt-1 truncate text-xs text-slate-500">{scopeLabel}</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Group Gross</p>
            <p className="mt-2 truncate text-2xl font-semibold text-[#0A2540] tabular-nums">
              {formatCurrency(scopedTotals.gross)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{periodLabel}</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">TDS / EPF / PT</p>
            <p className="mt-2 truncate text-2xl font-semibold text-[#0A2540] tabular-nums">
              {formatCurrency(scopedTotals.tds + scopedTotals.statutory)}
            </p>
            <p className="mt-1 text-xs text-slate-500">Statutory deductions</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Net Payable</p>
            <p className="mt-2 truncate text-2xl font-semibold text-[#0A2540] tabular-nums">
              {formatCurrency(scopedTotals.net)}
            </p>
            <div className="mt-1.5">
              <Badge variant={allScopedApproved ? "success" : "warning"}>
                {allScopedApproved
                  ? "HR Approved · Ready"
                  : "Pending HR Approval"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Pre-Payment HR Approval Gate */}
      {scopedApprovals.length > 0 && (
        <Card className="rounded-2xl border-amber-200/80 bg-amber-50/40">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <CardTitle>HR Pre-Payment Approval Gate</CardTitle>
            </div>
            <Badge variant={allScopedApproved ? "success" : "warning"}>
              {allScopedApproved ? "Cleared for Payment" : "Action Required"}
            </Badge>
          </CardHeader>
          <CardContent className="divide-y divide-amber-100 p-0">
            {scopedApprovals.map((item) => {
              const isBusy = busyApprovalId === item.id;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0A2540]">
                      {item.summary}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Amount: {formatCurrency(item.amountCents)} ·{" "}
                      {formatStatusLabel(item.status)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge
                      variant={
                        item.status === "approved"
                          ? "success"
                          : item.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {formatStatusLabel(item.status)}
                    </Badge>
                    {item.status === "pending" && onApprovalDecision ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onApprovalDecision(item.id, "approved")}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#0B5FFF] px-3.5 text-xs font-medium text-white hover:bg-[#0042C7] disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {isBusy ? "Saving..." : "HR Approve"}
                      </button>
                    ) : item.status === "pending" ? (
                      <Link
                        href="/admin?tab=approvals"
                        className="inline-flex min-h-9 items-center rounded-lg bg-[#0B5FFF] px-3.5 text-xs font-medium text-white hover:bg-[#0042C7]"
                      >
                        Review in Approvals
                      </Link>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Employee Payout Sheet for Selected Group */}
      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <CardTitle>Employee Payout Sheet — {scopeLabel}</CardTitle>
            <Badge variant="neutral">{scopedEmployees.length}</Badge>
          </div>
          <Badge variant={allScopedApproved ? "success" : "warning"}>
            {allScopedApproved ? "Approved · Ready for Payout" : "Awaiting HR Approval"}
          </Badge>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Payroll Group</th>
                <th className="px-5 py-3 text-right">Gross</th>
                <th className="px-5 py-3 text-right">TDS</th>
                <th className="px-5 py-3 text-right">EPF &amp; PT</th>
                <th className="px-5 py-3 text-right">Net Pay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedEmployees.map((emp) => {
                const line = estimateMonthlyPayrollLine(emp.compensationCents);
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <p className="font-medium text-[#0A2540]">{emp.name}</p>
                      <p className="text-xs text-slate-500">
                        {emp.role}
                        {emp.email ? ` · ${emp.email}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={emp.clientId ? "info" : "neutral"}>
                        {emp.clientName ?? DIRECT_EMPLOYER_NAME}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-[#0A2540] tabular-nums">
                      {formatCurrency(line.grossCents)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-slate-600 tabular-nums">
                      {formatCurrency(line.tdsCents)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-slate-600 tabular-nums">
                      {formatCurrency(line.statutoryCents)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold text-[#0A2540] tabular-nums">
                      {formatCurrency(line.netCents)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <TablePagination
          totalItems={scopedEmployees.length}
          pageSize={PAGE_SIZE}
          currentPage={payoutPage}
          onPageChange={setPayoutPage}
        />
      </Card>

      {/* Historical Runs */}
      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader>
          <CardTitle>Scheduled &amp; Completed Runs</CardTitle>
          <Badge variant="neutral">{payrollRuns.length} runs</Badge>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Period</th>
                <th className="px-5 py-3">Pay Date</th>
                <th className="px-5 py-3">Employees</th>
                <th className="px-5 py-3 text-right">Gross</th>
                <th className="px-5 py-3 text-right">TDS / EPF / PT</th>
                <th className="px-5 py-3 text-right">Net Payout</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payrollRuns.map((run) => (
                <tr key={run.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5 font-medium text-[#0A2540]">
                    {run.periodLabel}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {formatDate(run.payDate)}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {run.workerCount}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-[#0A2540] tabular-nums">
                    {formatCurrency(run.grossTotalCents)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-600 tabular-nums">
                    {formatCurrency(run.taxTotalCents)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#0A2540] tabular-nums">
                    {formatCurrency(run.netTotalCents)}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge
                      variant={
                        run.status === "paid" || run.status === "approved"
                          ? "success"
                          : run.status === "awaiting_approval"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {formatStatusLabel(run.status)}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Double-Entry Journal + Compliance */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="rounded-2xl border-slate-200/90 lg:col-span-8">
          <CardHeader>
            <CardTitle>Double-Entry Journal Preview ({periodLabel})</CardTitle>
            <Badge variant={balanced ? "success" : "danger"}>
              {balanced ? "Balanced (DR = CR)" : "Out of balance"}
            </Badge>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Account</th>
                  <th className="px-5 py-3">Memo</th>
                  <th className="px-5 py-3 text-right">Debit</th>
                  <th className="px-5 py-3 text-right">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledgerEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs text-slate-500">
                        {entry.accountCode}
                      </span>{" "}
                      <span className="font-medium text-[#0A2540]">
                        {entry.accountName}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {entry.memo}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-[#0A2540] tabular-nums">
                      {entry.entryType === "debit"
                        ? formatCurrency(entry.amountCents)
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-[#0A2540] tabular-nums">
                      {entry.entryType === "credit"
                        ? formatCurrency(entry.amountCents)
                        : "—"}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50/80 font-semibold">
                  <td className="px-5 py-3" colSpan={2}>
                    Total
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">
                    {formatCurrency(debitTotalCents)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">
                    {formatCurrency(creditTotalCents)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="rounded-2xl border-slate-200/90 lg:col-span-4">
          <CardHeader>
            <CardTitle>Compliance Readiness</CardTitle>
            <CalendarClock className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {statutoryDeadlines.map((item) => (
              <div key={item.id} className="space-y-1 px-5 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-[#0A2540]">
                    {item.title}
                  </p>
                  <Badge
                    variant={
                      item.status === "filed"
                        ? "success"
                        : item.status === "due_soon"
                          ? "warning"
                          : "info"
                    }
                    className="shrink-0"
                  >
                    {formatStatusLabel(item.status)}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {item.code} · {item.owner} · Due {formatDate(item.dueDate)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
