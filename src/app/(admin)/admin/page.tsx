import { Suspense } from "react";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";
import { DUMMY_ADMIN_DASHBOARD } from "@/lib/dumydata";
import { getSession } from "@/server/auth/session";
import AdminLoading from "./loading";

export const instant = false;

async function AdminDashboardLoader() {
  const session = await getSession();
  const initialData =
    process.env.NODE_ENV === "development" ? DUMMY_ADMIN_DASHBOARD : undefined;
  return (
    <AdminDashboardClient
      adminName={session?.name ?? "Admin"}
      initialData={initialData}
    />
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminDashboardLoader />
    </Suspense>
  );
}
