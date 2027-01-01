"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { parseApiError } from "@/lib/api-toast";
import type { AdminDashboardSnapshot } from "@/server/services/admin-dashboard";
import type { AdminTabId } from "@/types/domain";
import { AdminAssetsPanel } from "./admin-assets-panel";
import { AdminClientsPanel } from "./admin-clients-panel";
import { AdminCompanyPanel } from "./admin-company-panel";
import { AdminEmployeesContactsPanel } from "./admin-employees-contacts-panel";
import { AdminInflowPanel } from "./admin-inflow-panel";
import { AdminOutflowPanel } from "./admin-outflow-panel";
import { AdminOwnerOverview } from "./admin-owner-overview";
import { AdminPayrollAnalysisPanel } from "./admin-payroll-analysis-panel";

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
      assets: "Assets Registry",
      employees: "Employees & Contacts",
      payroll: "Payroll Analysis",
      clients: "Client Accounts",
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end">
        <h1 className="min-w-0 truncate text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
          {activeSectionMeta}
        </h1>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => void refreshDashboard()}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200 disabled:opacity-60 sm:min-h-9 sm:rounded-lg"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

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
      ) : snapshot ? (
        <div
          className={`min-w-0 transition-opacity duration-150 ${
            refreshing ? "opacity-70" : "opacity-100"
          }`}
          aria-busy={refreshing}
        >
          {activeTab === "overview" && (
            <AdminOwnerOverview
              ownerSummary={snapshot.ownerSummary}
              financeEntries={snapshot.financeEntries}
              onNavigateTab={handleNavigateTab}
            />
          )}

          {activeTab === "inflow" && (
            <AdminInflowPanel
              ownerSummary={snapshot.ownerSummary}
              financeEntries={snapshot.financeEntries}
            />
          )}

          {activeTab === "outflow" && (
            <AdminOutflowPanel
              ownerSummary={snapshot.ownerSummary}
              financeEntries={snapshot.financeEntries}
              salaryRanges={snapshot.salaryRanges}
            />
          )}

          {activeTab === "payroll" && (
            <AdminPayrollAnalysisPanel
              ownerSummary={snapshot.ownerSummary}
              salaryRanges={snapshot.salaryRanges}
              employees={snapshot.employees}
              clients={snapshot.clients}
              financeEntries={snapshot.financeEntries}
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
              ownerSummary={snapshot.ownerSummary}
              investments={snapshot.investments}
              financeEntries={snapshot.financeEntries}
              onDataChange={refreshDashboard}
            />
          )}

          {activeTab === "assets" && (
            <AdminAssetsPanel
              ownerSummary={snapshot.ownerSummary}
              assets={snapshot.assets}
              onDataChange={refreshDashboard}
            />
          )}

          {activeTab === "employees" && (
            <AdminEmployeesContactsPanel
              employees={snapshot.employees}
              clients={snapshot.clients}
              salaryRanges={snapshot.salaryRanges}
              onDataChange={refreshDashboard}
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
