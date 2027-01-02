import { NextResponse } from "next/server";
import { inferPaidCategory } from "@/lib/admin-constants";
import { DUMMY_ADMIN_DASHBOARD } from "@/lib/dumydata";
import {
  getHrPermissionsForEmail,
  getHrSidebarTabsForEmail,
  type HrPermissionsMap,
} from "@/server/auth/hr-permissions";
import type { HrTabId } from "@/types/domain";
import { handleDbError, requireHrOrAdminRead } from "@/server/security/admin-api";
import { getAdminDashboardSnapshot } from "@/server/services/admin-dashboard";
import type {
  AssetRecord,
  ClientAccount,
  FinanceEntryRecord,
  LeaveRequestRecord,
  OwnerFinancialSummary,
  SalaryRangeBucket,
  StatutoryDeadline,
  WorkerSummary,
} from "@/types/domain";

export interface HrDashboardSnapshot {
  organizationId: string;
  periodLabel: string;
  permissions: HrPermissionsMap;
  sidebarTabs: HrTabId[];
  employees: WorkerSummary[];
  clients: ClientAccount[];
  assets: AssetRecord[];
  leaveRequests: LeaveRequestRecord[];
  financeEntries: FinanceEntryRecord[];
  statutoryDeadlines: StatutoryDeadline[];
  ownerSummary: OwnerFinancialSummary;
  salaryRanges: {
    all: SalaryRangeBucket[];
    payroll: SalaryRangeBucket[];
    phoenix: SalaryRangeBucket[];
  };
}

function redactForHr(
  snapshot: typeof DUMMY_ADMIN_DASHBOARD,
  permissions: HrPermissionsMap,
  sidebarTabs: HrTabId[]
): HrDashboardSnapshot {
  const hrFinanceEntries = snapshot.financeEntries.filter((entry) => {
    const cat = inferPaidCategory(entry);
    return (
      cat === "Assets" ||
      cat === "Maintenance" ||
      cat === "Salaries" ||
      cat === "Payrolls"
    );
  });

  // Expose only workforce & asset summary metrics to HR; zero out owner-only treasury/profit fields.
  const redactedSummary: OwnerFinancialSummary = {
    ...snapshot.ownerSummary,
    payrollReceivedCents: 0,
    payrollPendingFromClientCents: 0,
    payrollRevenueCents: 0,
    payrollNetMarginCents: 0,
    capitalInvestmentCents: 0,
    totalInvestmentCents: snapshot.ownerSummary.assetPurchaseTotalCents,
    companyReceivedCents: 0,
    companyPaidCents: 0,
    companyPendingReceivableCents: 0,
    companyHoldPayableCents: 0,
    currentAccountBalanceCents: 0,
    companyExpenditureCents: 0,
    totalExpenditureCents: 0,
    companyRevenueCents: 0,
    companyTotalProfitCents: 0,
  };

  // Strip retainer values from client records exposed to HR dropdowns.
  const sanitizedClients: ClientAccount[] = snapshot.clients.map((c) => ({
    ...c,
    monthlyRetainerCents: 0,
  }));

  return {
    organizationId: snapshot.organizationId,
    periodLabel: snapshot.periodLabel,
    permissions,
    sidebarTabs,
    employees: snapshot.employees,
    clients: sanitizedClients,
    assets: snapshot.assets,
    leaveRequests: snapshot.leaveRequests,
    financeEntries: hrFinanceEntries,
    statutoryDeadlines: snapshot.statutoryDeadlines,
    ownerSummary: redactedSummary,
    salaryRanges: snapshot.salaryRanges,
  };
}

export async function GET(request: Request) {
  const auth = await requireHrOrAdminRead(request);
  if (!auth.ok) return auth.response;

  const permissions = getHrPermissionsForEmail(
    auth.session.email,
    auth.session.role
  );
  const sidebarTabs = getHrSidebarTabsForEmail(
    auth.session.email,
    auth.session.role
  );

  if (process.env.NODE_ENV === "development") {
    return NextResponse.json(
      redactForHr(DUMMY_ADMIN_DASHBOARD, permissions, sidebarTabs),
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error("HR dashboard query timed out"));
      }, 20_000);
    });
    const snapshot = await Promise.race([
      getAdminDashboardSnapshot(),
      timeoutPromise,
    ]);
    return NextResponse.json(redactForHr(snapshot, permissions, sidebarTabs), {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return handleDbError(error, "Unable to load HR portal data.");
  } finally {
    if (timer) clearTimeout(timer);
  }
}
