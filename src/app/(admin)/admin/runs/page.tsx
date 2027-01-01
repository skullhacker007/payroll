import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AdminPayrollPanel } from "@/components/admin/admin-payroll-panel";
import { getSession } from "@/server/auth/session";
import { getAdminDashboardSnapshot } from "@/server/services/admin-dashboard";

export const instant = false;

async function AdminPayrollLoader() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    notFound();
  }
  const snapshot = await getAdminDashboardSnapshot();

  return (
    <AdminPayrollPanel
      periodLabel={snapshot.periodLabel}
      payrollRuns={snapshot.payrollRuns}
      ledgerEntries={snapshot.ledgerEntries}
      statutoryDeadlines={snapshot.statutoryDeadlines}
      employees={snapshot.employees}
      clients={snapshot.clients}
      approvals={snapshot.approvals}
      debitTotalCents={snapshot.summary.debitTotalCents}
      creditTotalCents={snapshot.summary.creditTotalCents}
    />
  );
}

export default function AdminPayrollRunsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200/70" />
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200/60" />
        </div>
      }
    >
      <AdminPayrollLoader />
    </Suspense>
  );
}
