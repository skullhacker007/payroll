"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Building2,
  Landmark,
  LayoutDashboard,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdminTabId } from "@/types/domain";

export interface AdminNavItem {
  id: AdminTabId;
  href: string;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    id: "overview",
    href: "/admin",
    label: "Overview",
    mobileLabel: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "inflow",
    href: "/admin?tab=inflow",
    label: "Inflow",
    mobileLabel: "Inflow",
    icon: ArrowDownLeft,
  },
  {
    id: "outflow",
    href: "/admin?tab=outflow",
    label: "Outflow",
    mobileLabel: "Outflow",
    icon: ArrowUpRight,
  },
  {
    id: "company",
    href: "/admin?tab=company",
    label: "Dot Phoenix",
    mobileLabel: "Dot Phoenix",
    icon: Landmark,
  },
  {
    id: "assets",
    href: "/admin?tab=assets",
    label: "Assets & Maintenance",
    mobileLabel: "Assets",
    icon: Boxes,
  },
  {
    id: "employees",
    href: "/admin?tab=employees",
    label: "Employees List",
    mobileLabel: "Employees",
    icon: Users,
  },
  {
    id: "payroll",
    href: "/admin?tab=payroll",
    label: "Payroll Analysis",
    mobileLabel: "Payroll",
    icon: Wallet,
  },
  {
    id: "clients",
    href: "/admin?tab=clients",
    label: "Clients",
    mobileLabel: "Clients",
    icon: Building2,
  },
  {
    id: "hr_access",
    href: "/admin?tab=hr_access",
    label: "HR Portal",
    mobileLabel: "HR Portal",
    icon: ShieldCheck,
  },
];

function getActiveAdminTab(tabParam: string | null): AdminTabId {
  const match = ADMIN_NAV_ITEMS.find((item) => item.id === tabParam);
  return match ? match.id : "overview";
}

function AdminNavInner() {
  const searchParams = useSearchParams();
  const activeTab = getActiveAdminTab(searchParams.get("tab"));

  return (
    <nav className="flex flex-col gap-1 px-3 py-4" aria-label="Super admin navigation">
      {ADMIN_NAV_ITEMS.map(({ id, href, label, icon: Icon }) => {
        const isActive = activeTab === id;

        return (
          <Link
            key={id}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors",
              isActive
                ? "bg-[#0B5FFF] text-white"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminNav() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-1 px-3 py-4" aria-hidden="true">
          {ADMIN_NAV_ITEMS.map((item) => (
            <div key={item.id} className="h-11 rounded-xl bg-white/5" />
          ))}
        </div>
      }
    >
      <AdminNavInner />
    </Suspense>
  );
}

function AdminMobileNavInner() {
  const searchParams = useSearchParams();
  const activeTab = getActiveAdminTab(searchParams.get("tab"));

  return (
    <nav
      className="flex gap-1.5 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden"
      aria-label="Super admin mobile navigation"
    >
      {ADMIN_NAV_ITEMS.map(({ id, href, mobileLabel, icon: Icon }) => {
        const isActive = activeTab === id;

        return (
          <Link
            key={id}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-medium whitespace-nowrap transition-colors",
              isActive
                ? "bg-[#0B5FFF] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{mobileLabel}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminMobileNav() {
  return (
    <Suspense
      fallback={
        <div className="flex gap-1.5 overflow-hidden border-b border-slate-200 bg-white px-4 py-2 md:hidden" />
      }
    >
      <AdminMobileNavInner />
    </Suspense>
  );
}
