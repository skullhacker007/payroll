"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Check, Loader2, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { parseApiError } from "@/lib/api-toast";
import { formatStatusLabel } from "@/lib/utils";
import type { LeaveRequestRecord, WorkerSummary } from "@/types/domain";

interface HrLeavesPanelProps {
  leaveRequests: LeaveRequestRecord[];
  employees: WorkerSummary[];
  onDataChange: () => Promise<void>;
}

export function HrLeavesPanel({
  leaveRequests,
  employees,
  onDataChange,
}: HrLeavesPanelProps) {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState<
    "all" | LeaveRequestRecord["status"]
  >("all");
  const [query, setQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [workerName, setWorkerName] = useState("");
  const [department, setDepartment] = useState("Operations");
  const [leaveType, setLeaveType] =
    useState<LeaveRequestRecord["leaveType"]>("Casual Leave");
  const [dateRange, setDateRange] = useState("");
  const [days, setDays] = useState("1");
  const [reason, setReason] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leaveRequests.filter((req) => {
      if (statusFilter !== "all" && req.status !== statusFilter) return false;
      if (!q) return true;
      return (
        req.workerName.toLowerCase().includes(q) ||
        req.department.toLowerCase().includes(q) ||
        req.leaveType.toLowerCase().includes(q) ||
        req.reason.toLowerCase().includes(q)
      );
    });
  }, [leaveRequests, statusFilter, query]);

  async function handleStatusUpdate(
    id: string,
    status: LeaveRequestRecord["status"]
  ) {
    setUpdatingId(id);
    try {
      const response = await fetch(`/api/admin/leaves/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Update failed",
          parseApiError(data, "Could not update leave request.")
        );
        return;
      }
      await onDataChange();
      toast.success(
        `Leave ${status}`,
        "Employee leave status updated successfully."
      );
    } catch {
      toast.error("Connection error", "Unable to reach leave API.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const response = await fetch(`/api/admin/leaves/${id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Delete failed",
          parseApiError(data, "Could not delete leave request.")
        );
        return;
      }
      await onDataChange();
      toast.success("Leave deleted", "Leave request removed.");
    } catch {
      toast.error("Connection error", "Unable to reach leave API.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedDays = Number(days);
    if (!Number.isFinite(parsedDays) || parsedDays <= 0) {
      toast.error("Invalid days", "Enter a positive number of leave days.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/leaves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workerName: workerName.trim(),
          department: department.trim(),
          leaveType,
          dateRange: dateRange.trim(),
          days: parsedDays,
          reason: reason.trim(),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Could not add leave",
          parseApiError(data, "Please check the leave request fields.")
        );
        return;
      }
      setWorkerName("");
      setDateRange("");
      setDays("1");
      setReason("");
      setShowForm(false);
      await onDataChange();
      toast.success("Leave logged", "Leave request saved for review.");
    } catch {
      toast.error("Connection error", "Unable to reach leave API.");
    } finally {
      setSaving(false);
    }
  }

  const counts = {
    all: leaveRequests.length,
    pending: leaveRequests.filter((l) => l.status === "pending").length,
    approved: leaveRequests.filter((l) => l.status === "approved").length,
    declined: leaveRequests.filter((l) => l.status === "declined").length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1"
          role="group"
          aria-label="Filter leave requests by status"
        >
          {(["all", "pending", "approved", "declined"] as const).map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={`min-h-11 rounded-lg px-3 text-xs font-medium transition-colors sm:min-h-8 ${
                statusFilter === st
                  ? "bg-white text-[#0A2540] shadow-xs"
                  : "text-slate-600 hover:text-[#0A2540]"
              }`}
            >
              {formatStatusLabel(st)} ({counts[st]})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search leaves..."
              aria-label="Search leave requests"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:w-52 sm:text-sm"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#0B5FFF] px-4 text-xs font-semibold text-white transition hover:bg-[#0042C7] sm:min-h-9 sm:rounded-lg"
          >
            {showForm ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Log Leave
              </>
            )}
          </button>
        </div>
      </div>

      {showForm && (
        <Card className="rounded-2xl border-blue-200/80 bg-blue-50/30">
          <CardHeader>
            <CardTitle>Log Employee Leave Request</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreate}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div className="space-y-1">
                <label htmlFor="lv-worker" className="text-xs font-medium text-slate-700">
                  Employee
                </label>
                <input
                  id="lv-worker"
                  list="hr-employee-names"
                  required
                  value={workerName}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setWorkerName(nextName);
                    const match = employees.find(
                      (emp) => emp.name.toLowerCase() === nextName.toLowerCase()
                    );
                    if (match) setDepartment(match.department);
                  }}
                  placeholder="Select or type name"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
                <datalist id="hr-employee-names">
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.name} />
                  ))}
                </datalist>
              </div>
              <div className="space-y-1">
                <label htmlFor="lv-dept" className="text-xs font-medium text-slate-700">
                  Department
                </label>
                <input
                  id="lv-dept"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lv-type" className="text-xs font-medium text-slate-700">
                  Leave Type
                </label>
                <select
                  id="lv-type"
                  value={leaveType}
                  onChange={(e) =>
                    setLeaveType(e.target.value as LeaveRequestRecord["leaveType"])
                  }
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Earned Leave">Earned Leave</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="lv-range" className="text-xs font-medium text-slate-700">
                  Date Range
                </label>
                <input
                  id="lv-range"
                  required
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  placeholder="10 Jan – 12 Jan 2027"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lv-days" className="text-xs font-medium text-slate-700">
                  Days
                </label>
                <input
                  id="lv-days"
                  type="number"
                  min={1}
                  max={60}
                  required
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lv-reason" className="text-xs font-medium text-slate-700">
                  Reason
                </label>
                <input
                  id="lv-reason"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Personal work"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0A2540] px-5 text-sm font-medium text-white hover:bg-[#133557] disabled:opacity-60 sm:min-h-10"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Save Leave Request
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="rounded-2xl border-slate-200/80">
        <CardHeader>
          <CardTitle>All Employee Leave Requests</CardTitle>
          <Badge variant="neutral">{filtered.length}</Badge>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {filtered.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              No leave requests match this filter.
            </p>
          ) : (
            filtered.map((req) => {
              const busy = updatingId === req.id;
              return (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[#0A2540]">
                        {req.workerName}
                      </p>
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
                      {req.department} · {req.leaveType} · {req.dateRange} (
                      {req.days} {req.days === 1 ? "day" : "days"})
                    </p>
                    <p className="text-xs text-slate-500">{req.reason}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {req.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleStatusUpdate(req.id, "approved")}
                          className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 sm:min-h-9 sm:rounded-lg"
                        >
                          {busy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleStatusUpdate(req.id, "declined")}
                          className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-slate-100 px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60 sm:min-h-9 sm:rounded-lg"
                        >
                          Decline
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleStatusUpdate(req.id, "pending")}
                        className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-slate-100 px-3 text-xs font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-60 sm:min-h-9 sm:rounded-lg"
                      >
                        {busy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Reopen
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={deletingId === req.id}
                      onClick={() => void handleDelete(req.id)}
                      aria-label={`Delete leave request for ${req.workerName}`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 sm:min-h-9 sm:min-w-9 sm:rounded-lg"
                    >
                      {deletingId === req.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
