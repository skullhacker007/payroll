import { Suspense } from "react";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";
import { getSession } from "@/server/auth/session";
import AdminLoading from "./loading";

export const instant = false;

async function AdminDashboardLoader() {
  const session = await getSession();
  return <AdminDashboardClient adminName={session?.name ?? "Admin"} />;
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminDashboardLoader />
    </Suspense>
  );
}
