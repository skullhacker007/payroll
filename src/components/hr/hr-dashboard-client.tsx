"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { AdminAssetsPanel } from "@/components/admin/admin-assets-panel";
import { AdminEmployeesContactsPanel } from "@/components/admin/admin-employees-contacts-panel";
import { parseApiError } from "@/lib/api-toast";
import type { HrDashboardSnapshot } from "@/app/api/hr/dashboard/route";
import type { HrTabId } from "@/types/domain";
import {
  HrEmployeeRecordsPanel,
  type HrEmployeeModuleMode,
} from "./hr-employee-records-panel";
import { HrLeavesPanel } from "./hr-leaves-panel";
import { HrOverviewPanel } from "./hr-overview-panel";

interface HrDashboardClientProps {
  hrName: string;
}

const VALID_HR_TABS = new Set<HrTabId>([
  "overview",
  "assets",
  "employees",
  "payroll",
  "tax",
  "benefits",
  "leaves",
  "lifecycle",
  "profile",
]);

function resolveHrTab(param: string | null): HrTabId {
  if (param && VALID_HR_TABS.has(param as HrTabId)) {
    return param as HrTabId;
  }
  return "overview";
}

const TAB_TITLES: Record<HrTabId, string> = {
  overview: "HR Portal",
  assets: "Assets & Maintenance",
  employees: "Employees List",
  payroll: "Payslips & Hike",
  tax: "Tax & Form 16",
  benefits: "Insurance & Family",
  leaves: "Leave & Holidays",
  lifecycle: "Joining & Exit",
  profile: "Profile & Bank",
};

const EMPLOYEE_RECORD_TABS = new Set<HrEmployeeModuleMode>([
  "payroll",
  "tax",
  "benefits",
  "lifecycle",
  "profile",
]);

export function HrDashboardClient({ hrName }: HrDashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = resolveHrTab(searchParams.get("tab"));

  const [snapshot, setSnapshot] = useState<HrDashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [employeeScope, setEmployeeScope] = useState<
    "phoenix" | "payroll" | "all"
  >("all");
  const [isNavigating, startTransition] = useTransition();

  const refreshDashboard = useCallback(async () => {
    setLoadError(null);
    setRefreshing(true);
    try {
      const response = await fetch("/api/hr/dashboard", { cache: "no-store" });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setLoadError(parseApiError(data, "Unable to load HR portal data."));
        return;
      }
      setSnapshot(data as HrDashboardSnapshot);
    } catch {
      setLoadError("Connection error while fetching HR portal data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetch("/api/hr/dashboard", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!active) return;
        if (!response.ok) {
          setLoadError(parseApiError(data, "Unable to load HR portal data."));
          return;
        }
        setSnapshot(data as HrDashboardSnapshot);
      })
      .catch(() => {
        if (active) {
          setLoadError("Connection error while fetching HR portal data.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleNavigateTab = useCallback(
    (tab: HrTabId) => {
      if (tab === activeTab) return;
      const target = tab === "overview" ? "/hr" : `/hr?tab=${tab}`;
      startTransition(() => {
        router.push(target, { scroll: false });
      });
    },
    [activeTab, router, startTransition]
  );

  const pageTitle = useMemo(() => TAB_TITLES[activeTab], [activeTab]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            {pageTitle}
          </h1>
          {activeTab === "overview" && (
            <p className="mt-0.5 text-xs text-slate-500">
              Signed in as {hrName} · Managing all employees &amp; assets
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === "employees" && (
            <div
              className="flex gap-1 rounded-xl bg-slate-100 p-1"
              role="group"
              aria-label="Filter employees by scope"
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
            <span>Loading HR portal data...</span>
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
          <p className="font-semibold">Unable to load HR portal</p>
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
            <HrOverviewPanel
              employees={snapshot.employees}
              assets={snapshot.assets}
              leaveRequests={snapshot.leaveRequests}
              onNavigateTab={handleNavigateTab}
            />
          )}

          {activeTab === "employees" && (
            <AdminEmployeesContactsPanel
              employees={snapshot.employees}
              clients={snapshot.clients}
              salaryRanges={snapshot.salaryRanges}
              financeEntries={snapshot.financeEntries}
              scopeFilter={employeeScope}
              onDataChange={refreshDashboard}
            />
          )}

          {activeTab === "assets" && (
            <AdminAssetsPanel
              ownerSummary={snapshot.ownerSummary}
              assets={snapshot.assets}
              financeEntries={snapshot.financeEntries}
              onDataChange={refreshDashboard}
            />
          )}

          {activeTab === "leaves" && (
            <HrLeavesPanel
              leaveRequests={snapshot.leaveRequests}
              employees={snapshot.employees}
              onDataChange={refreshDashboard}
            />
          )}

          {EMPLOYEE_RECORD_TABS.has(activeTab as HrEmployeeModuleMode) && (
            <HrEmployeeRecordsPanel
              mode={activeTab as HrEmployeeModuleMode}
              employees={snapshot.employees}
              clients={snapshot.clients}
              onDataChange={refreshDashboard}
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
