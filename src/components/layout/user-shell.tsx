import * as React from "react";
import Link from "next/link";
import { VetanamLogo } from "@/components/brand/vetanam-logo";
import { UserMobileNav, UserNav } from "./user-nav";
import { LogoutButton } from "./logout-button";

interface UserShellProps {
  children: React.ReactNode;
  user: {
    name: string;
    email: string;
    department: string;
  };
  nextPayDate?: string | null;
}

export function UserShell({ children, user, nextPayDate }: UserShellProps) {

  return (
    <div className="flex min-h-dvh bg-slate-50 text-[#0A2540]">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex print:hidden">
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 px-5">
          <Link href="/" className="min-w-0">
            <VetanamLogo subtitle="Employee Portal" size="sm" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">
          <UserNav />
        </div>

        <div className="shrink-0 border-t border-slate-200 p-4">
          <div className="rounded-xl bg-blue-50/80 p-3.5">
            <p className="text-xs font-semibold text-[#0A2540]">
              {nextPayDate ? "Direct Deposit Active" : "Onboarding In Progress"}
            </p>
            <p className="mt-1 text-pretty text-[11px] leading-relaxed text-slate-600">
              {nextPayDate
                ? `Next salary payout scheduled for ${nextPayDate} via NEFT / IMPS.`
                : "No payroll cycle assigned yet. Your data starts fresh once HR completes onboarding."}
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 pt-[env(safe-area-inset-top)] sm:px-6 print:hidden">
          <div className="flex min-w-0 items-center">
            <Link href="/user" className="shrink-0 md:hidden">
              <VetanamLogo size="sm" />
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="truncate text-xs font-semibold text-[#0A2540]">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            </div>
            <LogoutButton />
          </div>
        </header>

        <UserMobileNav />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
