import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TulaMark, VetanamLogo } from "@/components/brand/vetanam-logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-[#F7F9FC]">
      {/* Subtle low-opacity ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {/* Soft diffused light washes */}
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#0B5FFF]/[0.07] blur-3xl sm:h-[560px] sm:w-[560px]" />
        <div className="absolute -bottom-28 -right-20 h-[380px] w-[380px] rounded-full bg-[#0A2540]/[0.06] blur-3xl sm:h-[520px] sm:w-[520px]" />
        <div className="absolute left-1/2 top-1/2 h-[320px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400/[0.06] blur-3xl" />

        {/* Architectural hairline grid fading toward edges */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(10,37,64,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(10,37,64,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_65%_at_50%_50%,#000_35%,transparent_100%)]" />

        {/* Faint Tula watermark mark */}
        <TulaMark className="absolute -bottom-16 -right-12 hidden h-80 w-80 text-[#0A2540]/[0.035] sm:block lg:h-[420px] lg:w-[420px]" />
      </div>

      <header className="relative z-20 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200/60 bg-white/70 px-4 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md sm:px-6 lg:px-8">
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
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sm:hidden">Home</span>
          <span className="hidden sm:inline">Back to Home</span>
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-12 lg:px-8">
        {children}
      </main>
    </div>
  );
}
