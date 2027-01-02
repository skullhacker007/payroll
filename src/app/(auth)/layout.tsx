import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { TulaMark, VetanamLogo } from "@/components/brand/vetanam-logo";
import { DIRECT_EMPLOYER_NAME } from "@/lib/admin-constants";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-[#F7F9FC] lg:grid-cols-2">
      {/* Left Brand Showcase — full-height dark navy split (desktop only) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0A2540] p-10 text-white lg:flex xl:p-14">
        {/* Ambient depth glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#0B5FFF]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.18)_0%,rgba(239,68,68,0.1)_40%,transparent_72%)] blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-[360px] w-[360px] rounded-full bg-sky-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_75%_70%_at_50%_50%,#000_30%,transparent_100%)]"
        />
        <TulaMark
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -right-14 h-80 w-80 text-white/[0.03]"
        />

        {/* Top brand link */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <VetanamLogo subtitle="Payroll Suite" size="sm" tone="light" />
          </Link>
        </div>

        {/* Center Phoenix showcase */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center py-8 text-center">
          <Image
            src="/download.png"
            alt={DIRECT_EMPLOYER_NAME}
            width={420}
            height={280}
            priority
            className="h-auto w-full max-w-[340px] object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.45)]"
          />
          <h2 className="mt-8 text-balance text-3xl font-bold tracking-tight text-white xl:text-4xl">
            {DIRECT_EMPLOYER_NAME}
          </h2>
          <div
            aria-hidden="true"
            className="mt-4 h-0.5 w-14 rounded-full bg-gradient-to-r from-[#0B5FFF] via-sky-300 to-amber-400"
          />
          <p className="mt-4 max-w-md text-pretty text-base leading-relaxed text-slate-300">
            Powering the World&apos;s Digital Evolution.
          </p>
        </div>

        {/* Bottom minimal trust bar */}
        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            Protected &amp; Audit-Logged
          </span>
          <span className="text-slate-400">Integer-Paise Precision</span>
        </div>
      </aside>

      {/* Right Sign-In Surface */}
      <div className="relative flex min-h-dvh flex-col overflow-hidden bg-[#F7F9FC]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-[360px] w-[360px] rounded-full bg-[#0B5FFF]/[0.06] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-[320px] w-[320px] rounded-full bg-[#0A2540]/[0.05] blur-3xl"
        />

        <header className="relative z-20 flex min-h-16 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top,0px)] sm:px-6 lg:justify-end lg:px-10">
          <Link
            href="/"
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] lg:hidden"
          >
            <VetanamLogo subtitle="Payroll Suite" size="sm" />
          </Link>

          <Link
            href="/"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-white/80 hover:text-[#0B5FFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sm:hidden">Home</span>
            <span className="hidden sm:inline">Back to Home</span>
          </Link>
        </header>

        <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-6 pb-[max(2rem,env(safe-area-inset-bottom,0px))] sm:px-8 lg:px-12">
          {children}
        </main>
      </div>
    </div>
  );
}
