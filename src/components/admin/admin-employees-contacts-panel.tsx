"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Loader2, Mail, Pencil, Phone, Plus, Search, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { useToast } from "@/components/ui/toast";
import { parseApiError } from "@/lib/api-toast";
import { DIRECT_EMPLOYER_NAME } from "@/lib/admin-constants";
import { formatCurrency, formatStatusLabel } from "@/lib/utils";
import type {
  ClientAccount,
  SalaryRangeBucket,
  WorkerSummary,
} from "@/types/domain";
import { SalaryRangeChart } from "./salary-range-chart";

interface AdminEmployeesContactsPanelProps {
  employees: WorkerSummary[];
  clients: ClientAccount[];
  salaryRanges: {
    all: SalaryRangeBucket[];
    payroll: SalaryRangeBucket[];
    phoenix: SalaryRangeBucket[];
  };
  onDataChange: () => Promise<void>;
}

export function AdminEmployeesContactsPanel({
  employees,
  clients,
  salaryRanges,
  onDataChange,
}: AdminEmployeesContactsPanelProps) {
  const toast = useToast();
  const [groupFilter, setGroupFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 7;
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("Operations");
  const [clientId, setClientId] = useState("");
  const [salaryInr, setSalaryInr] = useState("");
  const [status, setStatus] = useState<WorkerSummary["status"]>("active");

  const phoenixCount = employees.filter((e) => !e.clientId).length;
  const payrollCount = employees.length - phoenixCount;
  const phoenixSalary = employees
    .filter((e) => !e.clientId)
    .reduce((sum, e) => sum + e.compensationCents, 0);
  const payrollSalary = employees
    .filter((e) => Boolean(e.clientId))
    .reduce((sum, e) => sum + e.compensationCents, 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees
      .filter((emp) => {
        if (groupFilter === "phoenix" && emp.clientId) return false;
        if (groupFilter === "payroll" && !emp.clientId) return false;
        if (
          groupFilter !== "all" &&
          groupFilter !== "phoenix" &&
          groupFilter !== "payroll" &&
          emp.clientId !== groupFilter
        ) {
          return false;
        }
        if (!q) return true;
        return (
          emp.name.toLowerCase().includes(q) ||
          (emp.email ?? "").toLowerCase().includes(q) ||
          (emp.phone ?? "").toLowerCase().includes(q) ||
          emp.role.toLowerCase().includes(q) ||
          emp.department.toLowerCase().includes(q) ||
          (emp.clientName ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aIsPhoenix = a.clientId ? 1 : 0;
        const bIsPhoenix = b.clientId ? 1 : 0;
        if (aIsPhoenix !== bIsPhoenix) return aIsPhoenix - bIsPhoenix;
        return a.name.localeCompare(b.name);
      });
  }, [employees, groupFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedEmployees = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setEmail("");
    setPhone("");
    setRole("");
    setDepartment("Operations");
    setClientId("");
    setSalaryInr("");
    setStatus("active");
    setShowForm(false);
  };

  const openEdit = (emp: WorkerSummary) => {
    setEditingId(emp.id);
    setName(emp.name);
    setEmail(emp.email ?? "");
    setPhone(emp.phone ?? "");
    setRole(emp.role);
    setDepartment(emp.department);
    setClientId(emp.clientId ?? "");
    setSalaryInr(String(Math.round(emp.compensationCents / 100)));
    setStatus(emp.status);
    setShowForm(true);
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const salaryNum = Number(salaryInr);
    if (!Number.isFinite(salaryNum) || salaryNum < 0) {
      toast.error("Invalid salary", "Enter a valid monthly salary in INR.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        editingId ? `/api/admin/employees/${editingId}` : "/api/admin/employees",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim() || null,
            role: role.trim(),
            department: department.trim(),
            clientId: clientId || null,
            compensationCents: Math.round(salaryNum * 100),
            status,
          }),
        }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          editingId ? "Update failed" : "Could not add employee",
          parseApiError(data, "Please check employee details.")
        );
        return;
      }
      resetForm();
      await onDataChange();
      toast.success(
        editingId ? "Employee updated" : "Employee added",
        "Contact directory updated."
      );
    } catch {
      toast.error("Connection error", "Unable to reach employees API.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, empName: string) {
    setDeletingId(id);
    try {
      const response = await fetch(`/api/admin/employees/${id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Delete failed",
          parseApiError(data, "Unable to delete employee.")
        );
        return;
      }
      if (editingId === id) resetForm();
      await onDataChange();
      toast.success("Employee removed", `${empName} deleted.`);
    } catch {
      toast.error("Connection error", "Unable to reach employees API.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-3.5 sm:grid-cols-3">
        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">
              {DIRECT_EMPLOYER_NAME}
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#0A2540] tabular-nums">
              {phoenixCount}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {formatCurrency(phoenixSalary)}/mo
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">
              Payroll Employees
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#0B5FFF] tabular-nums">
              {payrollCount}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {formatCurrency(payrollSalary)}/mo
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">All Employees</p>
            <p className="mt-1.5 text-2xl font-semibold text-[#0A2540] tabular-nums">
              {employees.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {formatCurrency(phoenixSalary + payrollSalary)}/mo total
            </p>
          </CardContent>
        </Card>
      </section>

      <SalaryRangeChart
        all={salaryRanges.all}
        payroll={salaryRanges.payroll}
        phoenix={salaryRanges.phoenix}
        title="Salaries Breakdown"
      />

      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Employees Contact List</CardTitle>
            <Badge variant="neutral">{filtered.length}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search contacts..."
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:w-48 sm:rounded-lg sm:text-sm"
              />
            </div>

            <select
              aria-label="Filter employees by company or client"
              value={groupFilter}
              onChange={(e) => {
                setGroupFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
            >
              <option value="all">All ({employees.length})</option>
              <option value="phoenix">
                {DIRECT_EMPLOYER_NAME} ({phoenixCount})
              </option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => (showForm ? resetForm() : setShowForm(true))}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0B5FFF] px-3.5 text-xs font-medium text-white hover:bg-[#0042C7] sm:min-h-9 sm:rounded-lg"
            >
              {showForm ? (
                <>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Close
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Employee
                </>
              )}
            </button>
          </div>
        </CardHeader>

        {showForm && (
          <div className="border-b border-slate-100 bg-blue-50/30 p-5">
            <form
              onSubmit={handleSubmit}
              className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div className="space-y-1">
                <label htmlFor="emp-name" className="text-xs font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  id="emp-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="emp-email" className="text-xs font-medium text-slate-700">
                  Email
                </label>
                <input
                  id="emp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="emp-phone" className="text-xs font-medium text-slate-700">
                  Phone Number
                </label>
                <input
                  id="emp-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="emp-role" className="text-xs font-medium text-slate-700">
                  Role
                </label>
                <input
                  id="emp-role"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="emp-dept" className="text-xs font-medium text-slate-700">
                  Department
                </label>
                <input
                  id="emp-dept"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="emp-client" className="text-xs font-medium text-slate-700">
                  Assignment
                </label>
                <select
                  id="emp-client"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="">{DIRECT_EMPLOYER_NAME} (Internal)</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Payroll)
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="emp-sal" className="text-xs font-medium text-slate-700">
                  Monthly Salary (INR)
                </label>
                <input
                  id="emp-sal"
                  type="number"
                  min={0}
                  step="100"
                  required
                  value={salaryInr}
                  onChange={(e) => setSalaryInr(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="emp-status" className="text-xs font-medium text-slate-700">
                  Status
                </label>
                <select
                  id="emp-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as WorkerSummary["status"])
                  }
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="needs_review">Needs Review</option>
                </select>
              </div>
              <div className="flex justify-end sm:col-span-2 lg:col-span-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0A2540] px-5 text-sm font-medium text-white hover:bg-[#133557] disabled:opacity-60 sm:min-h-10"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {editingId ? "Save Changes" : "Save Employee"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Group</th>
                <th className="px-5 py-3">Contact</th>
                <th className="px-5 py-3 text-right">Monthly Salary</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No employees match your filter.
                  </td>
                </tr>
              ) : (
                pagedEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0A2540]">{emp.name}</p>
                      <p className="text-xs text-slate-500">
                        {emp.role} · {emp.department}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={emp.clientId ? "info" : "neutral"}>
                        {emp.clientName ?? DIRECT_EMPLOYER_NAME}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      <div className="space-y-0.5">
                        {emp.email && (
                          <p className="flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                            <span>{emp.email}</span>
                          </p>
                        )}
                        <p className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                          <span>{emp.phone || "No phone"}</span>
                        </p>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#0A2540] tabular-nums">
                      {formatCurrency(emp.compensationCents)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={
                          emp.status === "active"
                            ? "success"
                            : emp.status === "paused"
                              ? "warning"
                              : "danger"
                        }
                      >
                        {formatStatusLabel(emp.status)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(emp)}
                          aria-label={`Edit ${emp.name}`}
                          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-[#0B5FFF]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === emp.id}
                          onClick={() => handleDelete(emp.id, emp.name)}
                          aria-label={`Delete ${emp.name}`}
                          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                        >
                          {deletingId === emp.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      </Card>
    </div>
  );
}
