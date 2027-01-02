"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import {
  computeOwnerFinancialSummary,
  getDefaultDateFilter,
  matchesDateFilter,
  type DateFilterState,
} from "@/lib/admin-constants";
import { parseApiError } from "@/lib/api-toast";
import type { AdminDashboardSnapshot } from "@/server/services/admin-dashboard";
import type { AdminTabId } from "@/types/domain";
import { AdminAssetsPanel } from "./admin-assets-panel";
import { AdminClientsPanel } from "./admin-clients-panel";
import { AdminCompanyPanel } from "./admin-company-panel";
import { AdminEmployeesContactsPanel } from "./admin-employees-contacts-panel";
import { AdminHrAccessPanel } from "./admin-hr-access-panel";
import { AdminInflowPanel } from "./admin-inflow-panel";
import { AdminOutflowPanel } from "./admin-outflow-panel";
import { AdminOwnerOverview } from "./admin-owner-overview";
import { AdminPayrollAnalysisPanel } from "./admin-payroll-analysis-panel";
import { DateFilterBar } from "./date-filter-bar";

interface AdminDashboardClientProps {
  initialData?: AdminDashboardSnapshot;
  adminName: string;
}

const VALID_TABS = new Set<AdminTabId>([
  "overview",
  "inflow",
  "outflow",
  "payroll",
  "clients",
  "company",
  "assets",
  "employees",
  "hr_access",
]);

function resolveTab(param: string | null): AdminTabId {
  if (param && VALID_TABS.has(param as AdminTabId)) {
    return param as AdminTabId;
  }
  return "overview";
}

export function AdminDashboardClient({
  initialData,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = resolveTab(searchParams.get("tab"));

  const [snapshot, setSnapshot] = useState<AdminDashboardSnapshot | null>(
    initialData ?? null
  );
  const [loading, setLoading] = useState(!initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<DateFilterState>(() =>
    getDefaultDateFilter()
  );
  const [employeeScope, setEmployeeScope] = useState<
    "phoenix" | "payroll" | "all"
  >("all");
  const [isNavigating, startTransition] = useTransition();

  const refreshDashboard = useCallback(async () => {
    setLoadError(null);
    setRefreshing(true);
    try {
      const response = await fetch("/api/admin/dashboard", {
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setLoadError(parseApiError(data, "Unable to load dashboard data."));
        return;
      }
      setSnapshot(data as AdminDashboardSnapshot);
    } catch {
      setLoadError("Connection error while fetching dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (initialData) return;
    let active = true;

    fetch("/api/admin/dashboard", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!active) return;
        if (!response.ok) {
          setLoadError(parseApiError(data, "Unable to load dashboard data."));
          return;
        }
        setSnapshot(data as AdminDashboardSnapshot);
      })
      .catch(() => {
        if (active) {
          setLoadError("Connection error while fetching dashboard data.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialData]);

  const activeSectionMeta = useMemo(() => {
    const map: Record<AdminTabId, string> = {
      overview: "Overview",
      inflow: "Inflow",
      outflow: "Outflow",
      company: "Financials",
      assets: "Assets & Maintenance",
      employees: "Employees List",
      payroll: "Payroll Analysis",
      clients: "Client Accounts",
      hr_access: "HR Portal Access",
    };
    return map[activeTab];
  }, [activeTab]);

  const handleNavigateTab = useCallback(
    (tab: AdminTabId) => {
      if (tab === activeTab) return;
      const target = tab === "overview" ? "/admin" : `/admin?tab=${tab}`;
      startTransition(() => {
        router.push(target, { scroll: false });
      });
    },
    [activeTab, router, startTransition]
  );

  const filteredData = useMemo(() => {
    if (!snapshot) return null;
    if (dateFilter.mode === "all") {
      return {
        financeEntries: snapshot.financeEntries,
        investments: snapshot.investments,
        assets: snapshot.assets,
        ownerSummary: snapshot.ownerSummary,
      };
    }
    const financeEntries = snapshot.financeEntries.filter((e) =>
      matchesDateFilter(e.entryDate, dateFilter)
    );
    const investments = snapshot.investments.filter((i) =>
      matchesDateFilter(i.investedDate, dateFilter)
    );
    const assets = snapshot.assets.filter((a) =>
      matchesDateFilter(a.purchaseDate, dateFilter)
    );
    const ownerSummary = computeOwnerFinancialSummary({
      employees: snapshot.employees,
      clients: snapshot.clients,
      investments,
      assets,
      financeEntries,
    });
    return { financeEntries, investments, assets, ownerSummary };
  }, [snapshot, dateFilter]);

  const availableYears = useMemo(() => {
    const years = new Set<string>([String(new Date().getFullYear())]);
    if (snapshot) {
      for (const e of snapshot.financeEntries) years.add(e.entryDate.slice(0, 4));
      for (const i of snapshot.investments) years.add(i.investedDate.slice(0, 4));
      for (const a of snapshot.assets) years.add(a.purchaseDate.slice(0, 4));
    }
    return Array.from(years)
      .filter((y) => /^\d{4}$/.test(y))
      .sort((a, b) => Number(b) - Number(a));
  }, [snapshot]);

  const availableFys = useMemo(() => {
    const fys = new Set<string>();
    const addDate = (iso: string) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return;
      const start = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
      fys.add(`${start}-${String((start + 1) % 100).padStart(2, "0")}`);
    };
    addDate(new Date().toISOString());
    if (snapshot) {
      for (const e of snapshot.financeEntries) addDate(e.entryDate);
      for (const i of snapshot.investments) addDate(i.investedDate);
      for (const a of snapshot.assets) addDate(a.purchaseDate);
    }
    return Array.from(fys).sort((a, b) => b.localeCompare(a));
  }, [snapshot]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 truncate text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
          {activeSectionMeta}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === "employees" && (
            <div
              className="flex gap-1 rounded-xl bg-slate-100 p-1"
              role="group"
              aria-label="Filter employees and candidate payouts by scope"
            >
              {(
                [
                  { id: "phoenix", label: "Phoenix" },
                  { id: "payroll", label: "Payroll" },
                  { id: "all", label: "All" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={employeeScope === item.id}
                  onClick={() => setEmployeeScope(item.id)}
                  className={`min-h-11 rounded-lg px-3.5 text-xs font-medium transition-colors sm:min-h-8 ${
                    employeeScope === item.id
                      ? "bg-white text-[#0A2540] shadow-xs"
                      : "text-slate-600 hover:text-[#0A2540]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void refreshDashboard()}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-medium text-[#0A2540] shadow-xs ring-1 ring-slate-200/90 transition-colors hover:bg-slate-50 disabled:opacity-60 sm:min-h-9 sm:rounded-lg"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {activeTab !== "hr_access" && (
        <DateFilterBar
          value={dateFilter}
          onChange={setDateFilter}
          availableYears={availableYears}
          availableFys={availableFys}
          matchedCount={
            activeTab === "assets"
              ? (filteredData?.assets.length ?? 0)
              : (filteredData?.financeEntries.length ?? 0)
          }
          totalCount={
            activeTab === "assets"
              ? (snapshot?.assets.length ?? 0)
              : (snapshot?.financeEntries.length ?? 0)
          }
        />
      )}

      {(refreshing || isNavigating) && snapshot && (
        <div
          className="flex items-center gap-2 rounded-xl bg-blue-50 px-3.5 py-2 text-xs font-medium text-[#0B5FFF]"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>{isNavigating ? "Opening section..." : "Refreshing data..."}</span>
        </div>
      )}

      {loading && !snapshot ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#0B5FFF]" aria-hidden="true" />
            <span>Loading owner portal data...</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl bg-slate-200/70"
              />
            ))}
          </div>
        </div>
      ) : loadError && !snapshot ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          <p className="font-semibold">Unable to load dashboard</p>
          <p className="mt-1 text-xs text-rose-700">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void refreshDashboard();
            }}
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-rose-700 px-3.5 text-xs font-medium text-white hover:bg-rose-800 sm:min-h-9 sm:rounded-lg"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : snapshot && filteredData ? (
        <div
          className={`min-w-0 transition-opacity duration-150 ${
            refreshing ? "opacity-70" : "opacity-100"
          }`}
          aria-busy={refreshing}
        >
          {activeTab === "overview" && (
            <AdminOwnerOverview
              ownerSummary={filteredData.ownerSummary}
              financeEntries={filteredData.financeEntries}
              dateFilter={dateFilter}
              onNavigateTab={handleNavigateTab}
            />
          )}

          {activeTab === "inflow" && (
            <AdminInflowPanel
              ownerSummary={filteredData.ownerSummary}
              financeEntries={filteredData.financeEntries}
              dateFilter={dateFilter}
            />
          )}

          {activeTab === "outflow" && (
            <AdminOutflowPanel
              ownerSummary={filteredData.ownerSummary}
              financeEntries={filteredData.financeEntries}
              salaryRanges={snapshot.salaryRanges}
              dateFilter={dateFilter}
            />
          )}

          {activeTab === "payroll" && (
            <AdminPayrollAnalysisPanel
              ownerSummary={filteredData.ownerSummary}
              salaryRanges={snapshot.salaryRanges}
              employees={snapshot.employees}
              clients={snapshot.clients}
              financeEntries={filteredData.financeEntries}
              onDataChange={refreshDashboard}
            />
          )}

          {activeTab === "clients" && (
            <AdminClientsPanel
              clients={snapshot.clients}
              onDataChange={refreshDashboard}
            />
          )}

          {activeTab === "company" && (
            <AdminCompanyPanel
              ownerSummary={filteredData.ownerSummary}
              investments={filteredData.investments}
              financeEntries={filteredData.financeEntries}
              onDataChange={refreshDashboard}
            />
          )}

          {activeTab === "assets" && (
            <AdminAssetsPanel
              ownerSummary={filteredData.ownerSummary}
              assets={filteredData.assets}
              financeEntries={filteredData.financeEntries}
              onDataChange={refreshDashboard}
            />
          )}

          {activeTab === "employees" && (
            <AdminEmployeesContactsPanel
              employees={snapshot.employees}
              clients={snapshot.clients}
              salaryRanges={snapshot.salaryRanges}
              financeEntries={filteredData.financeEntries}
              scopeFilter={employeeScope}
              onDataChange={refreshDashboard}
            />
          )}

          {activeTab === "hr_access" && <AdminHrAccessPanel />}
        </div>
      ) : null}
    </div>
  );
}
