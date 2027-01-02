"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  ChevronRight,
  IndianRupee,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Search,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { useToast } from "@/components/ui/toast";
import {
  DIRECT_EMPLOYER_NAME,
  EMPLOYEE_DEPARTMENT_OPTIONS,
  EMPLOYEE_ROLE_OPTIONS,
  estimateMonthlyPayrollLine,
  getDepartmentForRole,
} from "@/lib/admin-constants";
import { parseApiError } from "@/lib/api-toast";
import { formatCurrency, formatDate, formatStatusLabel } from "@/lib/utils";
import type {
  ClientAccount,
  LeaveRequestRecord,
  WorkerStatus,
  WorkerSummary,
} from "@/types/domain";

interface AdminHrPanelProps {
  employees: WorkerSummary[];
  clients?: ClientAccount[];
  leaveRequests?: LeaveRequestRecord[];
  pendingLeavesCount: number;
  onNavigateApprovals: () => void;
  onDataChange: () => Promise<void>;
}

interface CompanyOption {
  id: string; // "direct" or client.id
  name: string;
  subtitle: string;
  isDirect: boolean;
  status: string;
  employeeCount: number;
  monthlyGrossCents: number;
}

export function AdminHrPanel({
  employees,
  clients = [],
  leaveRequests = [],
  pendingLeavesCount,
  onNavigateApprovals,
  onDataChange,
}: AdminHrPanelProps) {
  const toast = useToast();

  // 3-step drill-down state: Company -> Employee -> Records
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

  const [companyQuery, setCompanyQuery] = useState("");
  const [employeeQuery, setEmployeeQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | WorkerStatus>("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("");

  const roleOptions = useMemo(() => {
    const set = new Set<string>(EMPLOYEE_ROLE_OPTIONS);
    if (role.trim()) set.add(role.trim());
    return Array.from(set);
  }, [role]);

  const departmentOptions = useMemo(() => {
    const mapped = getDepartmentForRole(role);
    if (mapped) return [mapped];
    const set = new Set<string>(EMPLOYEE_DEPARTMENT_OPTIONS);
    if (department.trim()) set.add(department.trim());
    return Array.from(set);
  }, [role, department]);
  const [clientId, setClientId] = useState<string>("direct");
  const [salaryInr, setSalaryInr] = useState("100000");
  const [status, setStatus] = useState<WorkerStatus>("active");

  // Build clean list of companies (Dot Phoenix Solutions + Clients)
  const companies = useMemo<CompanyOption[]>(() => {
    const directStaff = employees.filter((e) => !e.clientId);
    const directGross = directStaff.reduce((s, e) => s + e.compensationCents, 0);

    const list: CompanyOption[] = [
      {
        id: "direct",
        name: DIRECT_EMPLOYER_NAME,
        subtitle: "Internal Company Payroll",
        isDirect: true,
        status: "active",
        employeeCount: directStaff.length,
        monthlyGrossCents: directGross,
      },
    ];

    for (const c of clients) {
      const staff = employees.filter((e) => e.clientId === c.id);
      list.push({
        id: c.id,
        name: c.name,
        subtitle: c.industry,
        isDirect: false,
        status: c.status,
        employeeCount: staff.length,
        monthlyGrossCents: staff.reduce((s, e) => s + e.compensationCents, 0),
      });
    }

    return list;
  }, [clients, employees]);

  const filteredCompanies = useMemo(() => {
    const q = companyQuery.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q)
    );
  }, [companies, companyQuery]);

  const selectedCompany = useMemo(
    () => companies.find((c) => c.id === selectedCompanyId) ?? null,
    [companies, selectedCompanyId]
  );

  const companyEmployees = useMemo(() => {
    if (!selectedCompanyId) return [];
    if (selectedCompanyId === "direct") {
      return employees.filter((e) => !e.clientId);
    }
    return employees.filter((e) => e.clientId === selectedCompanyId);
  }, [employees, selectedCompanyId]);

  const filteredEmployees = useMemo(() => {
    const q = employeeQuery.trim().toLowerCase();
    return companyEmployees.filter((emp) => {
      if (statusFilter !== "all" && emp.status !== statusFilter) return false;
      if (!q) return true;
      return (
        emp.name.toLowerCase().includes(q) ||
        (emp.email ?? "").toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q)
      );
    });
  }, [companyEmployees, employeeQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedEmployees = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredEmployees.slice(start, start + PAGE_SIZE);
  }, [filteredEmployees, safePage]);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === selectedEmployeeId) ?? null,
    [employees, selectedEmployeeId]
  );

  const employeeLeaves = useMemo(() => {
    if (!selectedEmployee) return [];
    const targetName = selectedEmployee.name.trim().toLowerCase();
    return leaveRequests.filter(
      (l) => l.workerName.trim().toLowerCase() === targetName
    );
  }, [leaveRequests, selectedEmployee]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setEmail("");
    setRole("");
    setDepartment("");
    setClientId(selectedCompanyId ?? "direct");
    setSalaryInr("100000");
    setStatus("active");
    setShowForm(false);
  };

  const openAddForm = () => {
    setEditingId(null);
    setName("");
    setEmail("");
    setRole("");
    setDepartment("");
    setClientId(selectedCompanyId ?? "direct");
    setSalaryInr("100000");
    setStatus("active");
    setShowForm(true);
  };

  const openEditForm = (emp: WorkerSummary) => {
    setEditingId(emp.id);
    setName(emp.name);
    setEmail(emp.email ?? "");
    setRole(emp.role);
    setDepartment(emp.department);
    setClientId(emp.clientId ?? "direct");
    setSalaryInr(String(Math.round(emp.compensationCents / 100)));
    setStatus(emp.status);
    setShowForm(true);
  };

  const handleSelectCompany = (id: string) => {
    setSelectedCompanyId(id);
    setSelectedEmployeeId(null);
    setEmployeeQuery("");
    setStatusFilter("all");
    setPage(1);
    setShowForm(false);
  };

  const handleBackToCompanies = () => {
    setSelectedCompanyId(null);
    setSelectedEmployeeId(null);
    setShowForm(false);
  };

  const handleBackToEmployees = () => {
    setSelectedEmployeeId(null);
    setShowForm(false);
  };

  async function handleSubmitEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedSalary = Number(salaryInr);
    if (!Number.isFinite(parsedSalary) || parsedSalary < 0) {
      toast.error("Invalid salary", "Enter a valid monthly gross amount in INR.");
      return;
    }

    const payload = {
      name: name.trim(),
      email: email.trim(),
      role: role.trim(),
      department: department.trim(),
      clientId: clientId === "direct" ? null : clientId,
      compensationCents: Math.round(parsedSalary * 100),
      status,
    };

    setSaving(true);
    try {
      const response = await fetch(
        editingId ? `/api/admin/employees/${editingId}` : "/api/admin/employees",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          editingId ? "Could not update employee" : "Could not add employee",
          parseApiError(data, "Please check employee details and try again.")
        );
        return;
      }

      const isEdit = Boolean(editingId);
      resetForm();
      await onDataChange();
      toast.success(
        isEdit ? "Employee updated" : "Employee added",
        "Saved to PostgreSQL."
      );
    } catch {
      toast.error("Connection error", "Unable to reach employees API.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEmployee(id: string, empName: string) {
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
      if (selectedEmployeeId === id) setSelectedEmployeeId(null);
      await onDataChange();
      toast.success("Employee removed", `${empName} deleted from database.`);
    } catch {
      toast.error("Connection error", "Unable to reach employees API.");
    } finally {
      setDeletingId(null);
    }
  }

  const formCard = showForm && (
    <Card className="rounded-2xl border-blue-200/80 bg-blue-50/30">
      <CardHeader>
        <CardTitle>
          {editingId ? "Edit Employee Record" : "Add New Employee"}
        </CardTitle>
        <Badge variant="info">Persisted to DB</Badge>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={handleSubmitEmployee}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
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
              Work Email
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
            <label htmlFor="emp-role" className="text-xs font-medium text-slate-700">
              Role / Designation
            </label>
            <select
              id="emp-role"
              required
              value={role}
              onChange={(e) => {
                const nextRole = e.target.value;
                setRole(nextRole);
                setDepartment(getDepartmentForRole(nextRole) ?? "");
              }}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
            >
              <option value="">Select role</option>
              {roleOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="emp-dept" className="text-xs font-medium text-slate-700">
              Department
            </label>
            <select
              id="emp-dept"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
            >
              <option value="">Select department</option>
              {departmentOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="emp-group" className="text-xs font-medium text-slate-700">
              Company
            </label>
            <select
              id="emp-group"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
            >
              <option value="direct">{DIRECT_EMPLOYER_NAME}</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="emp-salary" className="text-xs font-medium text-slate-700">
              Monthly Gross (INR)
            </label>
            <input
              id="emp-salary"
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
            <label htmlFor="emp-status" className="text-xs font-medium text-slate-700">
              Status
            </label>
            <select
              id="emp-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as WorkerStatus)}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
            >
              <option value="active">Active</option>
              <option value="needs_review">Needs Review</option>
              <option value="paused">Paused</option>
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-[#0A2540] px-4 text-sm font-medium text-white hover:bg-[#133557] disabled:opacity-60 sm:min-h-10"
            >
              {saving ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving...
                </span>
              ) : editingId ? (
                "Save Changes"
              ) : (
                "Save Employee"
              )}
            </button>
          </div>
        </form>
      </CardContent>
    </Card>
  );

  // Shared Breadcrumb Bar
  const breadcrumb = (
    <nav
      aria-label="HR navigation breadcrumb"
      className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500"
    >
      <button
        type="button"
        onClick={handleBackToCompanies}
        className={`rounded-lg px-2 py-1 transition-colors ${
          !selectedCompany
            ? "bg-slate-200/70 text-[#0A2540]"
            : "hover:bg-slate-100 hover:text-[#0A2540]"
        }`}
      >
        All Companies
      </button>
      {selectedCompany && (
        <>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <button
            type="button"
            onClick={handleBackToEmployees}
            className={`rounded-lg px-2 py-1 transition-colors ${
              !selectedEmployee
                ? "bg-slate-200/70 text-[#0A2540]"
                : "hover:bg-slate-100 hover:text-[#0A2540]"
            }`}
          >
            {selectedCompany.name}
          </button>
        </>
      )}
      {selectedEmployee && (
        <>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span className="rounded-lg bg-blue-50 px-2 py-1 text-[#0B5FFF]">
            {selectedEmployee.name}
          </span>
        </>
      )}
    </nav>
  );

  // =========================================================
  // STEP 1: SELECT COMPANY
  // =========================================================
  if (!selectedCompany) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-[#0A2540]">
              Step 1: Select a Company
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Choose a company to view only its employees and records.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={companyQuery}
                onChange={(e) => setCompanyQuery(e.target.value)}
                placeholder="Search companies..."
                aria-label="Search companies"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:h-10 sm:w-56 sm:text-sm"
              />
            </div>
            {pendingLeavesCount > 0 && (
              <button
                type="button"
                onClick={onNavigateApprovals}
                className="shrink-0"
              >
                <Badge variant="warning">
                  {pendingLeavesCount} pending leaves
                </Badge>
              </button>
            )}
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCompanies.map((company) => (
            <button
              key={company.id}
              type="button"
              onClick={() => handleSelectCompany(company.id)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left transition-all hover:border-[#0B5FFF]/50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5FFF]"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      company.isDirect
                        ? "bg-[#0A2540] text-white"
                        : "bg-blue-50 text-[#0B5FFF]"
                    }`}
                  >
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <Badge
                    variant={
                      company.isDirect
                        ? "info"
                        : company.status === "active"
                          ? "success"
                          : company.status === "onboarding"
                            ? "warning"
                            : "neutral"
                    }
                  >
                    {company.isDirect
                      ? "Own Company"
                      : formatStatusLabel(company.status)}
                  </Badge>
                </div>

                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-[#0A2540]">
                    {company.name}
                  </h3>
                  <p className="truncate text-xs text-slate-500">
                    {company.subtitle}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-medium text-[#0A2540] tabular-nums">
                    <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    {company.employeeCount}{" "}
                    {company.employeeCount === 1 ? "employee" : "employees"}
                  </span>
                  <span className="font-mono font-semibold text-slate-600 tabular-nums">
                    {formatCurrency(company.monthlyGrossCents)}/mo
                  </span>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0B5FFF]"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </section>
      </div>
    );
  }

  // =========================================================
  // STEP 3: SELECTED EMPLOYEE RECORDS
  // =========================================================
  if (selectedEmployee) {
    const payLine = estimateMonthlyPayrollLine(selectedEmployee.compensationCents);
    const isDeleting = deletingId === selectedEmployee.id;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {breadcrumb}
          <button
            type="button"
            onClick={handleBackToEmployees}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-slate-100 px-3 text-xs font-medium text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Employees
          </button>
        </div>

        {/* Employee Header Card */}
        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-center gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0A2540] text-white">
                <User className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-semibold text-[#0A2540]">
                    {selectedEmployee.name}
                  </h2>
                  <Badge
                    variant={
                      selectedEmployee.status === "active"
                        ? "success"
                        : selectedEmployee.status === "needs_review"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {formatStatusLabel(selectedEmployee.status)}
                  </Badge>
                </div>
                <p className="mt-0.5 truncate text-sm text-slate-500">
                  {selectedEmployee.role} · {selectedEmployee.department} ·{" "}
                  {selectedCompany.name}
                </p>
                {selectedEmployee.email && (
                  <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {selectedEmployee.email}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => openEditForm(selectedEmployee)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#0B5FFF] px-4 text-xs font-medium text-white hover:bg-[#0042C7]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Record
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() =>
                  handleDeleteEmployee(selectedEmployee.id, selectedEmployee.name)
                }
                aria-label={`Delete ${selectedEmployee.name}`}
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
              >
                {isDeleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </CardContent>
        </Card>

        {formCard}

        {/* Employee Monthly Payroll Breakdown */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="rounded-2xl border-slate-200/90">
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-500">Monthly Gross</p>
                <IndianRupee className="h-4 w-4 text-[#0B5FFF]" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-[#0A2540] tabular-nums">
                {formatCurrency(payLine.grossCents)}
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200/90">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-slate-500">
                Estimated TDS ({payLine.taxRateBps / 100}%)
              </p>
              <p className="mt-2 text-2xl font-semibold text-[#0A2540] tabular-nums">
                {formatCurrency(payLine.tdsCents)}
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200/90">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-slate-500">EPF &amp; PT</p>
              <p className="mt-2 text-2xl font-semibold text-[#0A2540] tabular-nums">
                {formatCurrency(payLine.statutoryCents)}
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200/90">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-slate-500">
                Estimated Net Pay
              </p>
              <p className="mt-2 text-2xl font-semibold text-emerald-700 tabular-nums">
                {formatCurrency(payLine.netCents)}
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Employee Leave Records + Record Metadata */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="rounded-2xl border-slate-200/90 lg:col-span-7">
            <CardHeader>
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[#0B5FFF]" aria-hidden="true" />
                <CardTitle>Leave Records</CardTitle>
              </div>
              <button
                type="button"
                onClick={onNavigateApprovals}
                className="text-xs font-medium text-[#0B5FFF] hover:underline"
              >
                Manage in Approvals
              </button>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {employeeLeaves.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">
                  No leave records found for {selectedEmployee.name}.
                </p>
              ) : (
                employeeLeaves.map((req) => (
                  <div key={req.id} className="space-y-1.5 px-5 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-[#0A2540]">
                        {req.leaveType} · {req.days}{" "}
                        {req.days === 1 ? "day" : "days"}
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
                    <p className="text-xs text-slate-500">
                      {req.dateRange} — {req.reason}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200/90 lg:col-span-5">
            <CardHeader>
              <CardTitle>Employment Details</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0 text-sm">
              <div className="flex items-center justify-between gap-2 px-5 py-3">
                <span className="text-slate-500">Company</span>
                <span className="font-medium text-[#0A2540]">
                  {selectedCompany.name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-5 py-3">
                <span className="text-slate-500">Department</span>
                <span className="font-medium text-[#0A2540]">
                  {selectedEmployee.department}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-5 py-3">
                <span className="text-slate-500">Designation</span>
                <span className="font-medium text-[#0A2540]">
                  {selectedEmployee.role}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-5 py-3">
                <span className="text-slate-500">Work Email</span>
                <span className="truncate font-medium text-[#0A2540]">
                  {selectedEmployee.email || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-5 py-3">
                <span className="text-slate-500">Record Created</span>
                <span className="font-medium text-[#0A2540]">
                  {formatDate(selectedEmployee.lastRunAt)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // =========================================================
  // STEP 2: LIST OF EMPLOYEES FOR SELECTED COMPANY
  // =========================================================
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {breadcrumb}
        <button
          type="button"
          onClick={handleBackToCompanies}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-slate-100 px-3 text-xs font-medium text-slate-700 hover:bg-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Change Company
        </button>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#0A2540]">
            {selectedCompany.name} — Employees
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Select an employee to view their full payroll and leave records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => (showForm ? resetForm() : openAddForm())}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B5FFF] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0042C7] sm:min-h-10"
        >
          {showForm ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              Close Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Employee
            </>
          )}
        </button>
      </div>

      {formCard}

      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex shrink-0 items-center gap-2.5">
            <CardTitle className="whitespace-nowrap">Employee List</CardTitle>
            <Badge variant="neutral">{filteredEmployees.length}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={employeeQuery}
                onChange={(e) => {
                  setEmployeeQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, email, role..."
                aria-label="Search company employees"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:h-9 sm:w-52 sm:rounded-lg sm:text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "all" | WorkerStatus);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:h-9 sm:rounded-lg sm:text-sm"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="needs_review">Needs Review</option>
              <option value="paused">Paused</option>
            </select>
          </div>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Work Email</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3 text-right">Monthly Gross</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Records</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No employees found for {selectedCompany.name}.
                  </td>
                </tr>
              ) : (
                pagedEmployees.map((emp) => (
                  <tr
                    key={emp.id}
                    className="cursor-pointer transition-colors hover:bg-blue-50/40"
                    onClick={() => {
                      setSelectedEmployeeId(emp.id);
                      setShowForm(false);
                    }}
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0A2540]">{emp.name}</p>
                      <p className="text-xs text-slate-500">{emp.role}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {emp.email || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {emp.department}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-[#0A2540] tabular-nums">
                      {formatCurrency(emp.compensationCents)}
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
                    <td className="px-5 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0B5FFF]">
                        View Records
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          totalItems={filteredEmployees.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      </Card>
    </div>
  );
}
