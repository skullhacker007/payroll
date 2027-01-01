import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AdminAuditPanel } from "@/components/admin/admin-audit-panel";
import { getSession } from "@/server/auth/session";
import { getAdminDashboardSnapshot } from "@/server/services/admin-dashboard";

export const instant = false;

async function AdminAuditLoader() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    notFound();
  }
  const snapshot = await getAdminDashboardSnapshot();

  return <AdminAuditPanel auditLogs={snapshot.auditLogs} />;
}

export default function AdminAuditPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200/70" />
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200/60" />
        </div>
      }
    >
      <AdminAuditLoader />
    </Suspense>
  );
}
