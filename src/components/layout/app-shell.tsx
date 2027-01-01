import * as React from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { NavLinks } from "./nav-links";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
            AP
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              AgentPayroll
            </p>
            <p className="truncate text-xs text-slate-500">
              AI-First Payroll OS
            </p>
          </div>
        </div>

        <NavLinks />

        <div className="mt-auto border-t border-slate-200 p-4">
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-900">
              Human Approval Gate
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              AI agents prepare payroll and tax checks. Payouts require explicit
              human sign-off.
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-sm font-semibold text-slate-900 md:hidden"
            >
              AgentPayroll
            </Link>
            <Badge variant="info">Preview Dataset</Badge>
            <span className="hidden text-xs text-slate-500 sm:inline">
              Double-entry ledger active
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/api/health"
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              API Health
            </Link>
            <Badge variant="success">4 Agents Online</Badge>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
