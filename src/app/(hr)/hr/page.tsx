import { Suspense } from "react";
import { notFound } from "next/navigation";
import { HrDashboardClient } from "@/components/hr/hr-dashboard-client";
import { getSession } from "@/server/auth/session";

export const instant = false;

async function HrPageContent() {
  const session = await getSession();
  if (!session || (session.role !== "hr" && session.role !== "admin")) {
    notFound();
  }

  return <HrDashboardClient hrName={session.name} />;
}

export default function HrPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-60 items-center justify-center text-sm text-slate-500">
          Loading HR Portal...
        </div>
      }
    >
      <HrPageContent />
    </Suspense>
  );
}
