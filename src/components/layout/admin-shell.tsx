import * as React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { VetanamLogo } from "@/components/brand/vetanam-logo";
import { AdminMobileNav, AdminNav } from "./admin-nav";
import { LogoutButton } from "./logout-button";

interface AdminShellProps {
  children: React.ReactNode;
  user: {
    name: string;
    email: string;
    department: string;
  };
}

export function AdminShell({ children, user }: AdminShellProps) {
  return (
    <div className="flex min-h-dvh bg-slate-50 text-[#0A2540]">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-[#0A2540] text-white md:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-white/10 px-5">
          <Link href="/admin" className="min-w-0">
            <VetanamLogo tone="light" size="sm" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">
          <AdminNav />
        </div>

        <div className="shrink-0 border-t border-white/10 p-4">
          <div className="flex items-center gap-2 rounded-xl bg-white/8 px-3.5 py-2.5 text-xs font-semibold text-white">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <span>Owner Access</span>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/admin" className="shrink-0 md:hidden">
              <VetanamLogo size="sm" />
            </Link>
            <div className="hidden items-center gap-2.5 md:flex">
              <span className="text-xs font-medium text-slate-600">
                Dot Phoenix Solutions &amp; Payroll
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="truncate text-xs font-semibold text-[#0A2540]">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            </div>
            <LogoutButton className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200 hover:text-[#0A2540] disabled:opacity-60 sm:min-h-9 sm:rounded-lg" />
          </div>
        </header>

        <AdminMobileNav />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
