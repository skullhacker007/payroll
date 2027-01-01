import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpen, HelpCircle, Home, LogIn, Mail } from "lucide-react";
import { TulaMark, VetanamLogo } from "@/components/brand/vetanam-logo";

export const metadata: Metadata = {
  title: "404 — Page Not Found | VETANAM",
  description: "The requested page could not be found.",
  robots: {
    index: false,
    follow: false,
  },
};

const QUICK_LINKS = [
  { href: "/help", label: "Help Center", icon: HelpCircle },
  { href: "/docs", label: "Documentation", icon: BookOpen },
  { href: "/contact", label: "Contact", icon: Mail },
] as const;

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-[#F7F9FC] text-[#0A2540]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#0B5FFF]/[0.07] blur-3xl sm:h-[560px] sm:w-[560px]" />
        <div className="absolute -bottom-28 -right-20 h-[380px] w-[380px] rounded-full bg-[#0A2540]/[0.06] blur-3xl sm:h-[520px] sm:w-[520px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(10,37,64,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(10,37,64,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_65%_at_50%_50%,#000_35%,transparent_100%)]" />
        <TulaMark className="absolute -bottom-16 -right-12 hidden h-80 w-80 text-[#0A2540]/[0.035] sm:block lg:h-[420px] lg:w-[420px]" />
      </div>

      <header className="relative z-10 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200/60 bg-white/75 px-4 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex min-h-11 shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF]"
        >
          <VetanamLogo subtitle="Payroll Suite" size="sm" />
        </Link>

        <Link
          href="/"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-white/80 hover:text-[#0B5FFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF]"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="sm:hidden">Home</span>
          <span className="hidden sm:inline">Back to Home</span>
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        <section
          aria-labelledby="not-found-heading"
          className="w-full max-w-lg text-center"
        >
          <div
            aria-hidden="true"
            className="mx-auto mb-3 flex items-center justify-center gap-3 text-[#0A2540]"
          >
            <span className="font-mono text-6xl font-bold tracking-tight tabular-nums sm:text-8xl">
              4
            </span>
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0B5FFF]/10 text-[#0B5FFF] sm:h-20 sm:w-20">
              <TulaMark className="h-9 w-9 sm:h-11 sm:w-11" />
            </span>
            <span className="font-mono text-6xl font-bold tracking-tight tabular-nums sm:text-8xl">
              4
            </span>
          </div>

          <h1
            id="not-found-heading"
            className="text-balance text-2xl font-bold tracking-tight text-[#0A2540] sm:text-3xl"
          >
            Page not found
          </h1>

          <p className="mx-auto mt-3 max-w-md text-pretty text-sm leading-6 text-slate-600 sm:text-base">
            The address you requested does not exist or may have been moved.
            Check the URL or continue from one of the links below.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:mx-auto sm:max-w-sm sm:grid-cols-2">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0B5FFF] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0042C7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF]"
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
              Go to Home
            </Link>

            <Link
              href="/login"
              className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-[#0A2540] shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF]"
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              Sign In
            </Link>
          </div>

          <nav
            aria-label="Helpful links"
            className="mt-8 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-slate-200/70 pt-6"
          >
            {QUICK_LINKS.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-white/80 hover:text-[#0B5FFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] sm:text-sm"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
        </section>
      </main>

      <footer className="relative z-10 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] text-center text-xs text-slate-500">
        VETANAM Payroll Suite
      </footer>
    </div>
  );
}
