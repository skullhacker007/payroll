import { Suspense } from "react";
import { notFound } from "next/navigation";
import { HrShell } from "@/components/layout/hr-shell";
import { getHrSidebarTabsForEmail } from "@/server/auth/hr-permissions";
import { getSession } from "@/server/auth/session";

export const instant = false;

async function HrAuthGate({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || (session.role !== "hr" && session.role !== "admin")) {
    notFound();
  }

  const allowedTabs = getHrSidebarTabsForEmail(session.email, session.role);

  return (
    <HrShell
      allowedTabs={allowedTabs}
      user={{
        name: session.name,
        email: session.email,
        role: session.role,
      }}
    >
      {children}
    </HrShell>
  );
}

export default function HrLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading HR Portal...
        </div>
      }
    >
      <HrAuthGate>{children}</HrAuthGate>
    </Suspense>
  );
}
