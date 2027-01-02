"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Boxes,
  BriefcaseBusiness,
  CalendarCheck,
  FileText,
  HeartPulse,
  LayoutDashboard,
  ReceiptIndianRupee,
  UserCircle,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { HrTabId } from "@/types/domain";

export interface HrNavItem {
  id: HrTabId;
  href: string;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}

export const HR_NAV_ITEMS: HrNavItem[] = [
  {
    id: "overview",
    href: "/hr",
    label: "HR Portal",
    mobileLabel: "HR Portal",
    icon: LayoutDashboard,
  },
  {
    id: "assets",
    href: "/hr?tab=assets",
    label: "Assets & Maintenance",
    mobileLabel: "Assets",
    icon: Boxes,
  },
  {
    id: "employees",
    href: "/hr?tab=employees",
    label: "Employees List",
    mobileLabel: "Employees",
    icon: Users,
  },
  {
    id: "payroll",
    href: "/hr?tab=payroll",
    label: "Payslips & Hike",
    mobileLabel: "Payslips",
    icon: FileText,
  },
  {
    id: "tax",
    href: "/hr?tab=tax",
    label: "Tax & Form 16",
    mobileLabel: "Tax",
    icon: ReceiptIndianRupee,
  },
  {
    id: "benefits",
    href: "/hr?tab=benefits",
    label: "Insurance & Family",
    mobileLabel: "Insurance",
    icon: HeartPulse,
  },
  {
    id: "leaves",
    href: "/hr?tab=leaves",
    label: "Leave & Holidays",
    mobileLabel: "Leaves",
    icon: CalendarCheck,
  },
  {
    id: "lifecycle",
    href: "/hr?tab=lifecycle",
    label: "Joining & Exit",
    mobileLabel: "Lifecycle",
    icon: BriefcaseBusiness,
  },
  {
    id: "profile",
    href: "/hr?tab=profile",
    label: "Profile & Bank",
    mobileLabel: "Profiles",
    icon: UserCircle,
  },
];

function getActiveHrTab(tabParam: string | null): HrTabId {
  const match = HR_NAV_ITEMS.find((item) => item.id === tabParam);
  return match ? match.id : "overview";
}

function HrNavInner({ allowedTabs }: { allowedTabs?: HrTabId[] }) {
  const searchParams = useSearchParams();
  const activeTab = getActiveHrTab(searchParams.get("tab"));
  const items = allowedTabs
    ? HR_NAV_ITEMS.filter((item) => allowedTabs.includes(item.id))
    : HR_NAV_ITEMS;

  return (
    <nav className="flex flex-col gap-1 px-3 py-4" aria-label="HR navigation">
      {items.map(({ id, href, label, icon: Icon }) => {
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
                : "text-slate-600 hover:bg-slate-100 hover:text-[#0A2540]"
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

export function HrNav({ allowedTabs }: { allowedTabs?: HrTabId[] }) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-1 px-3 py-4" aria-hidden="true">
          {HR_NAV_ITEMS.map((item) => (
            <div key={item.id} className="h-11 rounded-xl bg-slate-100" />
          ))}
        </div>
      }
    >
      <HrNavInner allowedTabs={allowedTabs} />
    </Suspense>
  );
}

function HrMobileNavInner({ allowedTabs }: { allowedTabs?: HrTabId[] }) {
  const searchParams = useSearchParams();
  const activeTab = getActiveHrTab(searchParams.get("tab"));
  const items = allowedTabs
    ? HR_NAV_ITEMS.filter((item) => allowedTabs.includes(item.id))
    : HR_NAV_ITEMS;

  return (
    <nav
      className="flex gap-1.5 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden print:hidden"
      aria-label="HR mobile navigation"
    >
      {items.map(({ id, href, mobileLabel, icon: Icon }) => {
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

export function HrMobileNav({ allowedTabs }: { allowedTabs?: HrTabId[] }) {
  return (
    <Suspense
      fallback={
        <div className="flex gap-1.5 overflow-hidden border-b border-slate-200 bg-white px-4 py-2 md:hidden" />
      }
    >
      <HrMobileNavInner allowedTabs={allowedTabs} />
    </Suspense>
  );
}
