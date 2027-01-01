import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/layout/admin-shell";
import { getSession } from "@/server/auth/session";

export const instant = false;

async function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    notFound();
  }

  return (
    <AdminShell
      user={{
        name: session.name,
        email: session.email,
        department: session.department,
      }}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading Admin Console...
        </div>
      }
    >
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
