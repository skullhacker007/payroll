"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusiness,
  CalendarCheck,
  FileText,
  Gift,
  HeartPulse,
  Home,
  ReceiptIndianRupee,
  UserCircle,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const USER_NAV_ITEMS = [
  { href: "/user", label: "Overview", icon: Home },
  { href: "/user/payslips", label: "Payslips & Hike", icon: FileText },
  { href: "/user/tax", label: "Tax & Form 16", icon: ReceiptIndianRupee },
  { href: "/user/benefits", label: "Insurance & Family", icon: HeartPulse },
  { href: "/user/leave", label: "Leave & Holidays", icon: CalendarCheck },
  { href: "/user/team", label: "Team & Assets", icon: Users },
  { href: "/user/perks", label: "Offers & Rewards", icon: Gift },
  { href: "/user/lifecycle", label: "Joining & Exit", icon: BriefcaseBusiness },
  { href: "/user/profile", label: "Profile & Bank", icon: UserCircle },
];

export function UserNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 px-3 py-4" aria-label="Employee navigation">
      {USER_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive =
          href === "/user" ? pathname === "/user" : pathname.startsWith(href);

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
              isActive
                ? "bg-[#0B5FFF] text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-[#0A2540]"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function UserMobileNav() {
  const pathname = usePathname();

  return (
    <nav
      className="flex gap-1.5 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden print:hidden"
      aria-label="Employee mobile navigation"
    >
      {USER_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive =
          href === "/user" ? pathname === "/user" : pathname.startsWith(href);

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors",
              isActive
                ? "bg-[#0B5FFF] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
