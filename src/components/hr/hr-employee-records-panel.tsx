"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Loader2, Mail, Pencil, Phone, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { useToast } from "@/components/ui/toast";
import { parseApiError } from "@/lib/api-toast";
import {
  DIRECT_EMPLOYER_NAME,
  estimateMonthlyPayrollLine,
} from "@/lib/admin-constants";
import { formatCurrency, formatDate, formatStatusLabel } from "@/lib/utils";
import type { ClientAccount, WorkerSummary } from "@/types/domain";

export type HrEmployeeModuleMode =
  | "payroll"
  | "tax"
  | "benefits"
  | "lifecycle"
  | "profile";

interface HrEmployeeRecordsPanelProps {
  mode: HrEmployeeModuleMode;
  employees: WorkerSummary[];
  clients: ClientAccount[];
  onDataChange: () => Promise<void>;
}

const MODE_META: Record<
  HrEmployeeModuleMode,
  { title: string; subtitle: string }
> = {
  payroll: {
    title: "Payslips & Hike Overview",
    subtitle: "Monthly gross, deductions & estimated net pay for all employees",
  },
  tax: {
    title: "Tax & Form 16 Overview",
    subtitle: "Monthly & projected annual TDS estimates for all employees",
  },
  benefits: {
    title: "Insurance & Family Coverage",
    subtitle: "Benefit eligibility & active enrollment status across all staff",
  },
  lifecycle: {
    title: "Joining & Exit Tracker",
    subtitle: "Onboarding date, department placement & employment status",
  },
  profile: {
    title: "Employee Profile & Bank Directory",
    subtitle: "Work email, phone, company assignment & verification status",
  },
};

export function HrEmployeeRecordsPanel({
  mode,
  employees,
  clients,
  onDataChange,
}: HrEmployeeRecordsPanelProps) {
  const toast = useToast();
  const [scope, setScope] = useState<"all" | "phoenix" | "payroll">("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("Operations");
  const [clientId, setClientId] = useState("");
  const [salaryInr, setSalaryInr] = useState("");
  const [status, setStatus] = useState<WorkerSummary["status"]>("active");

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

  const openEditForm = (emp: WorkerSummary) => {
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
    const parsedSalary = Number(salaryInr);
    if (!Number.isFinite(parsedSalary) || parsedSalary < 0) {
      toast.error("Invalid salary", "Enter a valid monthly gross amount in INR.");
      return;
    }

    const isEdit = Boolean(editingId);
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
            compensationCents: Math.round(parsedSalary * 100),
            status,
          }),
        }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          isEdit ? "Could not update employee" : "Could not add employee",
          parseApiError(data, "Please check employee details and try again.")
        );
        return;
      }
      resetForm();
      await onDataChange();
      toast.success(
        isEdit ? "Employee updated" : "Employee added",
        "Record saved successfully."
      );
    } catch {
      toast.error("Connection error", "Unable to reach employees API.");
    } finally {
      setSaving(false);
    }
  }

  const clientMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of clients) map.set(c.id, c.name);
    return map;
  }, [clients]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees.filter((emp) => {
      if (scope === "phoenix" && emp.clientId) return false;
      if (scope === "payroll" && !emp.clientId) return false;
      if (!q) return true;
      const orgName = emp.clientId
        ? (clientMap.get(emp.clientId) ?? "")
        : DIRECT_EMPLOYER_NAME;
      return (
        emp.name.toLowerCase().includes(q) ||
        (emp.email ?? "").toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q) ||
        orgName.toLowerCase().includes(q)
      );
    });
  }, [employees, scope, query, clientMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const totals = useMemo(() => {
    let gross = 0;
    let tds = 0;
    let statutory = 0;
    let net = 0;
    for (const emp of filtered) {
      const line = estimateMonthlyPayrollLine(emp.compensationCents);
      gross += line.grossCents;
      tds += line.tdsCents;
      statutory += line.statutoryCents;
      net += line.netCents;
    }
    return { gross, tds, statutory, net };
  }, [filtered]);

  const meta = MODE_META[mode];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex gap-1 rounded-xl bg-slate-100 p-1"
          role="group"
          aria-label="Filter employees by scope"
        >
          {(
            [
              { id: "all", label: "All" },
              { id: "phoenix", label: "Phoenix" },
              { id: "payroll", label: "Payroll" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={scope === item.id}
              onClick={() => {
                setScope(item.id);
                setPage(1);
              }}
              className={`min-h-11 rounded-lg px-3.5 text-xs font-medium transition-colors sm:min-h-8 ${
                scope === item.id
                  ? "bg-white text-[#0A2540] shadow-xs"
                  : "text-slate-600 hover:text-[#0A2540]"
              }`}
            >
              {item.label}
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
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search employees..."
              aria-label="Search employees"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:w-64 sm:text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => (showForm ? resetForm() : setShowForm(true))}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#0B5FFF] px-4 text-xs font-semibold text-white transition hover:bg-[#0042C7] sm:min-h-9 sm:rounded-lg"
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
      </div>

      {showForm && (
        <Card className="rounded-2xl border-blue-200/80 bg-blue-50/30">
          <CardHeader>
            <CardTitle>
              {editingId ? "Edit Employee Record" : "Add Employee Entry"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit}
              className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div className="space-y-1">
                <label htmlFor="hr-emp-name" className="text-xs font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  id="hr-emp-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="hr-emp-email" className="text-xs font-medium text-slate-700">
                  Work Email
                </label>
                <input
                  id="hr-emp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="hr-emp-phone" className="text-xs font-medium text-slate-700">
                  Phone
                </label>
                <input
                  id="hr-emp-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="hr-emp-role" className="text-xs font-medium text-slate-700">
                  Role / Designation
                </label>
                <input
                  id="hr-emp-role"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="hr-emp-dept" className="text-xs font-medium text-slate-700">
                  Department
                </label>
                <input
                  id="hr-emp-dept"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="hr-emp-company" className="text-xs font-medium text-slate-700">
                  Company
                </label>
                <select
                  id="hr-emp-company"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="">{DIRECT_EMPLOYER_NAME}</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="hr-emp-salary" className="text-xs font-medium text-slate-700">
                  Monthly Gross (INR)
                </label>
                <input
                  id="hr-emp-salary"
                  type="number"
                  min={0}
                  step="500"
                  required
                  value={salaryInr}
                  onChange={(e) => setSalaryInr(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="hr-emp-status" className="text-xs font-medium text-slate-700">
                  Status
                </label>
                <select
                  id="hr-emp-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as WorkerSummary["status"])
                  }
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="active">Active</option>
                  <option value="needs_review">Needs Review</option>
                  <option value="paused">Paused</option>
                  <option value="deactive">Deactive</option>
                </select>
              </div>
              <div className="flex items-end justify-end gap-2 sm:col-span-2 lg:col-span-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex min-h-11 items-center rounded-xl bg-slate-100 px-4 text-sm font-medium text-slate-700 hover:bg-slate-200 sm:min-h-10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0A2540] px-5 text-sm font-medium text-white hover:bg-[#133557] disabled:opacity-60 sm:min-h-10"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {editingId ? "Update Entry" : "Save Entry"}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {(mode === "payroll" || mode === "tax") && (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="rounded-2xl border-slate-200/80">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-slate-500">Employees</p>
              <p className="mt-2 text-2xl font-semibold text-[#0A2540] tabular-nums">
                {filtered.length}
              </p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-slate-200/80">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-slate-500">Monthly Gross</p>
              <p className="mt-2 text-2xl font-semibold text-[#0A2540] tabular-nums">
                {formatCurrency(totals.gross)}
              </p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-slate-200/80">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-slate-500">
                {mode === "tax" ? "Projected Annual TDS" : "Monthly TDS"}
              </p>
              <p className="mt-2 text-2xl font-semibold text-[#0A2540] tabular-nums">
                {formatCurrency(mode === "tax" ? totals.tds * 12 : totals.tds)}
              </p>
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-slate-200/80">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-slate-500">
                {mode === "tax" ? "Monthly EPF & PT" : "Estimated Net Pay"}
              </p>
              <p className="mt-2 text-2xl font-semibold text-emerald-700 tabular-nums">
                {formatCurrency(mode === "tax" ? totals.statutory : totals.net)}
              </p>
            </CardContent>
          </Card>
        </section>
      )}

      <Card className="rounded-2xl border-slate-200/80">
        <CardHeader>
          <div className="min-w-0">
            <CardTitle>{meta.title}</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">{meta.subtitle}</p>
          </div>
          <Badge variant="neutral">{filtered.length}</Badge>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-y border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-4 py-3">Company</th>
                  {mode === "payroll" && (
                    <>
                      <th className="px-4 py-3 text-right">Gross / mo</th>
                      <th className="px-4 py-3 text-right">Deductions</th>
                      <th className="px-5 py-3 text-right">Net Pay</th>
                    </>
                  )}
                  {mode === "tax" && (
                    <>
                      <th className="px-4 py-3 text-right">Annual Gross</th>
                      <th className="px-4 py-3 text-right">TDS / mo</th>
                      <th className="px-5 py-3 text-right">Est. Annual TDS</th>
                    </>
                  )}
                  {mode === "benefits" && (
                    <>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Coverage</th>
                      <th className="px-5 py-3">Status</th>
                    </>
                  )}
                  {mode === "lifecycle" && (
                    <>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Joined</th>
                      <th className="px-5 py-3">Stage</th>
                    </>
                  )}
                  {mode === "profile" && (
                    <>
                      <th className="px-4 py-3">Contact</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Status</th>
                    </>
                  )}
                  <th className="px-5 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paged.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No employees match your filter.
                    </td>
                  </tr>
                ) : (
                  paged.map((emp) => {
                    const orgName = emp.clientId
                      ? (clientMap.get(emp.clientId) ?? "Client Payroll")
                      : DIRECT_EMPLOYER_NAME;
                    const line = estimateMonthlyPayrollLine(emp.compensationCents);

                    return (
                      <tr key={emp.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-[#0A2540]">{emp.name}</p>
                          <p className="text-xs text-slate-500">{emp.role}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {orgName}
                        </td>

                        {mode === "payroll" && (
                          <>
                            <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#0A2540]">
                              {formatCurrency(line.grossCents)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-600">
                              {formatCurrency(line.tdsCents + line.statutoryCents)}
                            </td>
                            <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-emerald-700">
                              {formatCurrency(line.netCents)}
                            </td>
                          </>
                        )}

                        {mode === "tax" && (
                          <>
                            <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#0A2540]">
                              {formatCurrency(line.grossCents * 12)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-600">
                              {formatCurrency(line.tdsCents)}
                            </td>
                            <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-[#0A2540]">
                              {formatCurrency(line.tdsCents * 12)}
                            </td>
                          </>
                        )}

                        {mode === "benefits" && (
                          <>
                            <td className="px-4 py-3.5 text-xs text-slate-600">
                              {emp.department}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-600">
                              {emp.status === "active"
                                ? "Eligible (GMC / EPF)"
                                : "Pending Review"}
                            </td>
                            <td className="px-5 py-3.5">
                              <Badge
                                variant={
                                  emp.status === "active" ? "success" : "warning"
                                }
                              >
                                {formatStatusLabel(emp.status)}
                              </Badge>
                            </td>
                          </>
                        )}

                        {mode === "lifecycle" && (
                          <>
                            <td className="px-4 py-3.5 text-xs text-slate-600">
                              {emp.department}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-600">
                              {formatDate(emp.lastRunAt)}
                            </td>
                            <td className="px-5 py-3.5">
                              <Badge
                                variant={
                                  emp.status === "active"
                                    ? "success"
                                    : emp.status === "needs_review"
                                      ? "warning"
                                      : "neutral"
                                }
                              >
                                {formatStatusLabel(emp.status)}
                              </Badge>
                            </td>
                          </>
                        )}

                        {mode === "profile" && (
                          <>
                            <td className="px-4 py-3.5 text-xs text-slate-600">
                              <div className="space-y-0.5">
                                {emp.email && (
                                  <p className="flex items-center gap-1.5">
                                    <Mail className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                                    <span>{emp.email}</span>
                                  </p>
                                )}
                                {emp.phone && (
                                  <p className="flex items-center gap-1.5">
                                    <Phone className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                                    <span>{emp.phone}</span>
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-600">
                              {emp.department}
                            </td>
                            <td className="px-4 py-3.5">
                              <Badge
                                variant={
                                  emp.status === "active"
                                    ? "success"
                                    : emp.status === "needs_review"
                                      ? "warning"
                                      : "neutral"
                                }
                              >
                                {formatStatusLabel(emp.status)}
                              </Badge>
                            </td>
                          </>
                        )}
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openEditForm(emp)}
                            aria-label={`Edit ${emp.name}`}
                            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-blue-50 hover:text-[#0B5FFF]"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <TablePagination
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>
    </div>
  );
}
