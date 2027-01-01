"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ClipboardCheck,
  IndianRupee,
  Loader2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { DIRECT_EMPLOYER_NAME } from "@/lib/admin-constants";
import { formatCurrency, formatDate, formatStatusLabel } from "@/lib/utils";
import type { AdminApprovalItem } from "@/server/services/admin-dashboard";
import type { LeaveRequestRecord } from "@/types/domain";

interface AdminApprovalsPanelProps {
  approvals: AdminApprovalItem[];
  leaveRequests: LeaveRequestRecord[];
  busyApprovalId: string | null;
  busyLeaveId?: string | null;
  onApprovalDecision: (approvalId: string, decision: "approved" | "rejected") => void;
  onLeaveDecision: (id: string, decision: "approved" | "declined") => void;
}

function formatApprovalActionLabel(action: string): string {
  if (action === "hr_approve_direct_payroll") {
    return `${DIRECT_EMPLOYER_NAME} Payroll (Pre-Payment)`;
  }
  if (action.startsWith("hr_approve_client:")) {
    return `Client Payroll · ${action.slice("hr_approve_client:".length)}`;
  }
  return formatStatusLabel(action);
}

export function AdminApprovalsPanel({
  approvals,
  leaveRequests,
  busyApprovalId,
  busyLeaveId = null,
  onApprovalDecision,
  onLeaveDecision,
}: AdminApprovalsPanelProps) {
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "completed"
  >("all");
  const [approvalPage, setApprovalPage] = useState(1);
  const [leavePage, setLeavePage] = useState(1);
  const PAGE_SIZE = 8;

  const pendingPayroll = useMemo(
    () => approvals.filter((a) => a.status === "pending"),
    [approvals]
  );
  const pendingLeaves = useMemo(
    () => leaveRequests.filter((l) => l.status === "pending"),
    [leaveRequests]
  );
  const pendingAmountCents = useMemo(
    () => pendingPayroll.reduce((sum, a) => sum + a.amountCents, 0),
    [pendingPayroll]
  );

  const visibleApprovals = useMemo(() => {
    if (statusFilter === "pending") return approvals.filter((a) => a.status === "pending");
    if (statusFilter === "completed") return approvals.filter((a) => a.status !== "pending");
    return approvals;
  }, [approvals, statusFilter]);

  const visibleLeaves = useMemo(() => {
    if (statusFilter === "pending") return leaveRequests.filter((l) => l.status === "pending");
    if (statusFilter === "completed") return leaveRequests.filter((l) => l.status !== "pending");
    return leaveRequests;
  }, [leaveRequests, statusFilter]);

  const totalPending = pendingPayroll.length + pendingLeaves.length;

  const pagedApprovals = useMemo(() => {
    const start = (approvalPage - 1) * PAGE_SIZE;
    return visibleApprovals.slice(start, start + PAGE_SIZE);
  }, [approvalPage, visibleApprovals]);

  const pagedLeaves = useMemo(() => {
    const start = (leavePage - 1) * PAGE_SIZE;
    return visibleLeaves.slice(start, start + PAGE_SIZE);
  }, [leavePage, visibleLeaves]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#0A2540]">
            Approvals Center
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Review and sign off on payroll runs, statutory tax checks, and
            employee leave requests.
          </p>
        </div>

        <div className="flex w-fit gap-1 rounded-xl bg-slate-100 p-1">
          {(["all", "pending", "completed"] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => {
                setStatusFilter(filter);
                setApprovalPage(1);
                setLeavePage(1);
              }}
              className={`min-h-9 rounded-lg px-3.5 text-xs font-medium transition-colors sm:min-h-8 ${
                statusFilter === filter
                  ? "bg-white text-[#0A2540] shadow-xs"
                  : "text-slate-600 hover:text-[#0A2540]"
              }`}
            >
              {formatStatusLabel(filter)}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="flex items-center gap-3.5 p-5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-500">
                Total Pending
              </p>
              <p className="text-2xl font-semibold text-[#0A2540] tabular-nums">
                {totalPending}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="flex items-center gap-3.5 p-5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0B5FFF]">
              <IndianRupee className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-500">
                Payroll &amp; Tax
              </p>
              <p className="text-2xl font-semibold text-[#0A2540] tabular-nums">
                {pendingPayroll.length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="flex items-center gap-3.5 p-5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-500">
                Leave Requests
              </p>
              <p className="text-2xl font-semibold text-[#0A2540] tabular-nums">
                {pendingLeaves.length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="p-5">
            <p className="truncate text-xs font-medium text-slate-500">
              Awaiting Sign-Off
            </p>
            <p className="mt-1 truncate text-2xl font-semibold text-[#0A2540] tabular-nums">
              {formatCurrency(pendingAmountCents)}
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Payroll & Compliance Approvals */}
      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <CardTitle>Payroll &amp; Compliance Approvals</CardTitle>
            <Badge variant={pendingPayroll.length > 0 ? "warning" : "success"}>
              {visibleApprovals.length} items
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {visibleApprovals.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">
              No payroll approvals in this view.
            </p>
          ) : (
            pagedApprovals.map((item) => {
              const isBusy = busyApprovalId === item.id;
              return (
                <div key={item.id} className="space-y-3 px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#0A2540]">
                          {item.submittedBy}
                        </span>
                        <Badge
                          variant={
                            item.status === "approved"
                              ? "success"
                              : item.status === "rejected"
                                ? "danger"
                                : item.riskLevel === "high"
                                  ? "danger"
                                  : "warning"
                          }
                        >
                          {item.status === "pending"
                            ? `${item.riskLevel} priority`
                            : formatStatusLabel(item.status)}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        {item.department} · {formatApprovalActionLabel(item.action)} ·{" "}
                        {formatDate(item.createdAt)}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-semibold text-[#0A2540] tabular-nums">
                      {formatCurrency(item.amountCents)}
                    </span>
                  </div>

                  <p className="text-pretty text-xs leading-relaxed text-slate-600">
                    {item.summary}
                  </p>

                  {item.status === "pending" && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onApprovalDecision(item.id, "approved")}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0B5FFF] px-4 text-xs font-medium text-white transition-colors hover:bg-[#0042C7] disabled:opacity-60 sm:min-h-9 sm:rounded-lg"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {isBusy ? "Saving..." : "Approve"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onApprovalDecision(item.id, "rejected")}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-100 px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 sm:min-h-9 sm:rounded-lg"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
        <TablePagination
          totalItems={visibleApprovals.length}
          pageSize={PAGE_SIZE}
          currentPage={approvalPage}
          onPageChange={setApprovalPage}
        />
      </Card>

      {/* HR Leave Approvals */}
      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <CardTitle>HR Leave Approvals</CardTitle>
            <Badge variant={pendingLeaves.length > 0 ? "warning" : "success"}>
              {visibleLeaves.length} items
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {visibleLeaves.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">
              No leave requests in this view.
            </p>
          ) : (
            pagedLeaves.map((req) => {
              const isLeaveBusy = busyLeaveId === req.id;
              return (
              <div key={req.id} className="space-y-2.5 px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0A2540]">
                      {req.workerName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {req.department} · {req.leaveType} · {req.days}{" "}
                      {req.days === 1 ? "day" : "days"}
                    </p>
                  </div>
                  <Badge
                    variant={
                      req.status === "approved"
                        ? "success"
                        : req.status === "declined"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {formatStatusLabel(req.status)}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600">
                  {req.dateRange} — {req.reason}
                </p>
                {req.status === "pending" && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isLeaveBusy}
                      onClick={() => onLeaveDecision(req.id, "approved")}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0B5FFF] px-4 text-xs font-medium text-white hover:bg-[#0042C7] disabled:opacity-60 sm:min-h-9 sm:rounded-lg"
                    >
                      {isLeaveBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isLeaveBusy ? "Saving..." : "Approve"}
                    </button>
                    <button
                      type="button"
                      disabled={isLeaveBusy}
                      onClick={() => onLeaveDecision(req.id, "declined")}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-100 px-4 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 sm:min-h-9 sm:rounded-lg"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Decline
                    </button>
                  </div>
                )}
              </div>
              );
            })
          )}
        </CardContent>
        <TablePagination
          totalItems={visibleLeaves.length}
          pageSize={PAGE_SIZE}
          currentPage={leavePage}
          onPageChange={setLeavePage}
        />
      </Card>
    </div>
  );
}
