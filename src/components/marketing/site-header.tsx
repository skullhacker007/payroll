"use client";

import { useState } from "react";
import Link from "next/link";
import { LifeBuoy, LogIn, Menu, X } from "lucide-react";
import { VetanamLogo } from "@/components/brand/vetanam-logo";

const NAV_LINKS = [
  { href: "/#products", label: "Payroll Suite" },
  { href: "/#compliance", label: "Compliance" },
  { href: "/#workflow", label: "How It Works" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#portals", label: "Portals" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="inline-flex min-h-11 shrink-0 items-center"
        >
          <VetanamLogo subtitle="Payroll Suite" />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap text-sm font-medium text-slate-600 transition-colors hover:text-[#0B5FFF]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Actions: Support & Login */}
        <div className="hidden items-center gap-2.5 sm:flex">
          <Link
            href="/help"
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold text-[#0A2540] transition-colors hover:bg-slate-100 hover:text-[#0B5FFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF]"
          >
            <LifeBuoy className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Support</span>
          </Link>
          <Link
            href="/login"
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0B5FFF] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0042C7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF]"
          >
            <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Login</span>
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[#0A2540] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] lg:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Responsive Mobile Drawer */}
      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
          <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0B5FFF]"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 sm:hidden">
            <Link
              href="/help"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-slate-100 px-4 text-sm font-semibold text-[#0A2540] hover:bg-slate-200"
            >
              <LifeBuoy className="h-4 w-4 shrink-0" aria-hidden="true" />
              Support
            </Link>
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#0B5FFF] px-4 text-sm font-semibold text-white hover:bg-[#0042C7]"
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
