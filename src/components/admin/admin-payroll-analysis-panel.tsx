"use client";

import { useMemo, useState } from "react";
import { Mail, Phone, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { DIRECT_EMPLOYER_NAME } from "@/lib/admin-constants";
import { formatCurrency, formatStatusLabel } from "@/lib/utils";
import type {
  ClientAccount,
  FinanceEntryRecord,
  OwnerFinancialSummary,
  SalaryRangeBucket,
  WorkerSummary,
} from "@/types/domain";
import { AdminFinanceLedger } from "./admin-finance-panel";
import { SalaryRangeChart } from "./salary-range-chart";

interface AdminPayrollAnalysisPanelProps {
  ownerSummary: OwnerFinancialSummary;
  salaryRanges: {
    all: SalaryRangeBucket[];
    payroll: SalaryRangeBucket[];
    phoenix: SalaryRangeBucket[];
  };
  employees: WorkerSummary[];
  clients: ClientAccount[];
  financeEntries: FinanceEntryRecord[];
  onDataChange: () => Promise<void>;
}

export function AdminPayrollAnalysisPanel({
  ownerSummary: s,
  salaryRanges,
  employees,
  clients,
  financeEntries,
  onDataChange,
}: AdminPayrollAnalysisPanelProps) {
  const [query, setQuery] = useState("");
  const [scopeFilter, setScopeFilter] = useState<"phoenix" | "payroll" | "all">(
    "payroll"
  );
  const [clientFilter, setClientFilter] = useState("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 7;

  const handleScopeChange = (next: "phoenix" | "payroll" | "all") => {
    setScopeFilter(next);
    setClientFilter("all");
    setPage(1);
  };

  const filteredPayrollContacts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees
      .filter((emp) => {
        if (scopeFilter === "phoenix" && emp.clientId) return false;
        if (scopeFilter === "payroll" && !emp.clientId) return false;
        if (clientFilter !== "all" && emp.clientId !== clientFilter) {
          return false;
        }
        if (!q) return true;
        return (
          emp.name.toLowerCase().includes(q) ||
          (emp.email ?? "").toLowerCase().includes(q) ||
          (emp.phone ?? "").toLowerCase().includes(q) ||
          (emp.clientName ?? "").toLowerCase().includes(q) ||
          emp.role.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aIsPhoenix = a.clientId ? 1 : 0;
        const bIsPhoenix = b.clientId ? 1 : 0;
        if (aIsPhoenix !== bIsPhoenix) return aIsPhoenix - bIsPhoenix;
        return a.name.localeCompare(b.name);
      });
  }, [employees, query, scopeFilter, clientFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPayrollContacts.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const pagedContacts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredPayrollContacts.slice(start, start + PAGE_SIZE);
  }, [filteredPayrollContacts, safePage]);

  const kpis = [
    {
      label: "Total Received",
      value: formatCurrency(s.payrollReceivedCents),
      sub: "From payroll clients",
    },
    {
      label: "Pending from Payroll",
      value: formatCurrency(s.payrollPendingFromClientCents),
      sub: "Receivable balance",
    },
    {
      label: "Total Revenue",
      value: formatCurrency(s.payrollRevenueCents),
      sub: "Received + pending",
    },
  ];

  const scopeLabels: Record<"phoenix" | "payroll" | "all", string> = {
    phoenix: "Phoenix",
    payroll: "Payroll",
    all: "All",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-600">
          Client receipts only — candidate payouts live in Employees List.
        </p>
        <div
          className="flex gap-1 rounded-xl bg-slate-100 p-1"
          role="group"
          aria-label="Filter payroll analysis by scope"
        >
          {(["phoenix", "payroll", "all"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={scopeFilter === item}
              onClick={() => handleScopeChange(item)}
              className={`min-h-11 rounded-lg px-3.5 text-xs font-medium transition-colors sm:min-h-8 ${
                scopeFilter === item
                  ? "bg-white text-[#0A2540] shadow-xs"
                  : "text-slate-600 hover:text-[#0A2540]"
              }`}
            >
              {scopeLabels[item]}
            </button>
          ))}
        </div>
      </div>

      <section className="grid gap-3.5 sm:grid-cols-3">
        {kpis.map((item) => (
          <Card key={item.label} className="rounded-2xl border-slate-200/90">
            <CardContent className="p-4">
              <p className="truncate text-xs font-medium text-slate-500">
                {item.label}
              </p>
              <p className="mt-2 truncate text-lg font-semibold text-[#0A2540] tabular-nums xl:text-xl">
                {item.value}
              </p>
              <p className="mt-1 truncate text-[11px] text-slate-500">
                {item.sub}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-3.5 sm:grid-cols-3">
        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">
              Phoenix Employees
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#0A2540] tabular-nums">
              {s.phoenixEmployeesCount}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {formatCurrency(s.phoenixMonthlySalaryCents)}/mo
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">
              Payroll Employees
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#0B5FFF] tabular-nums">
              {s.payrollEmployeesCount}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {formatCurrency(s.payrollMonthlySalaryCents)}/mo
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Clients</p>
            <p className="mt-1.5 text-2xl font-semibold text-[#0A2540] tabular-nums">
              {s.clientCount}
            </p>
          </CardContent>
        </Card>
      </section>

      <SalaryRangeChart
        all={salaryRanges.all}
        payroll={salaryRanges.payroll}
        phoenix={salaryRanges.phoenix}
        scope={scopeFilter}
        hideScopeToggle
        title="Salary Ranges (0–25K, 25K–50K, 50K–1L, 1L–1.5L, >1.5L)"
      />

      <AdminFinanceLedger
        scope="payroll"
        scopeFilter={scopeFilter}
        hidePayrollPayouts
        title="Payroll Cashflow Entries"
        entries={financeEntries}
        clients={clients}
        onDataChange={onDataChange}
      />

      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <CardTitle>Payroll Employees Contact List</CardTitle>
            <Badge variant="info">{filteredPayrollContacts.length}</Badge>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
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
                placeholder="Search name, email, phone..."
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:w-56 sm:rounded-lg sm:text-sm"
              />
            </div>
            {scopeFilter !== "phoenix" && (
              <select
                aria-label="Filter by client"
                value={clientFilter}
                onChange={(e) => {
                  setClientFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              >
                <option value="all">
                  All {scopeFilter === "payroll" ? "Clients" : "Groups"}
                </option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Client</th>
                <th className="px-5 py-3">Contact</th>
                <th className="px-5 py-3 text-right">Monthly Salary</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayrollContacts.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No contacts match your filter.
                  </td>
                </tr>
              ) : (
                pagedContacts.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0A2540]">{emp.name}</p>
                      <p className="text-xs text-slate-500">
                        {emp.role} · {emp.department}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {emp.clientName ?? DIRECT_EMPLOYER_NAME}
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
                              : emp.status === "deactive"
                                ? "neutral"
                                : "danger"
                        }
                      >
                        {formatStatusLabel(emp.status)}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          totalItems={filteredPayrollContacts.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      </Card>
    </div>
  );
}
