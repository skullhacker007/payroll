import * as React from "react";
import Link from "next/link";
import { VetanamLogo } from "@/components/brand/vetanam-logo";
import type { HrTabId } from "@/types/domain";
import { HrMobileNav, HrNav } from "./hr-nav";
import { LogoutButton } from "./logout-button";

interface HrShellProps {
  children: React.ReactNode;
  allowedTabs?: HrTabId[];
  user: {
    name: string;
    email: string;
    role: "admin" | "hr";
  };
}

export function HrShell({ children, allowedTabs, user }: HrShellProps) {
  const isAdmin = user.role === "admin";

  return (
    <div className="flex min-h-dvh bg-slate-50 text-[#0A2540]">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex print:hidden">
        <div className="flex h-16 shrink-0 items-center border-b border-slate-200 px-5">
          <Link href="/hr" className="min-w-0">
            <VetanamLogo subtitle="HR Portal" size="sm" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">
          <HrNav allowedTabs={allowedTabs} />
        </div>

        <div className="shrink-0 border-t border-slate-200 p-4">
          <div className="rounded-xl bg-blue-50/80 px-3.5 py-2.5">
            <p className="text-xs font-semibold text-[#0A2540]">
              {isAdmin ? "Super Admin View" : "HR Operations"}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-600">
              All employees &amp; assets
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur sm:px-6 print:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/hr" className="shrink-0 md:hidden">
              <VetanamLogo subtitle="HR Portal" size="sm" />
            </Link>
            <div className="hidden items-center gap-2.5 md:flex">
              <span className="text-xs font-medium text-slate-600">
                People, Assets &amp; Maintenance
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

        <HrMobileNav allowedTabs={allowedTabs} />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
