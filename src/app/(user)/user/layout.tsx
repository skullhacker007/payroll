import { Suspense } from "react";
import { notFound } from "next/navigation";
import { UserShell } from "@/components/layout/user-shell";
import { getSession } from "@/server/auth/session";
import { getEmployeePortalData } from "@/server/services/employee-portal";

async function UserAuthGate({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "user") {
    notFound();
  }

  const portal = getEmployeePortalData({
    userId: session.userId,
    name: session.name,
    email: session.email,
    department: session.department,
  });

  return (
    <UserShell
      user={{
        name: session.name,
        email: session.email,
        department: session.department,
      }}
      nextPayDate={portal.payslips[0]?.payDate ?? null}
    >
      {children}
    </UserShell>
  );
}

export const instant = false;

export default function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading Employee Portal...
        </div>
      }
    >
      <UserAuthGate>{children}</UserAuthGate>
    </Suspense>
  );
}
