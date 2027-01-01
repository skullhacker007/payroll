import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "About Us | VETANAM",
  description:
    "The story, mission, principles, and technology behind VETANAM — balanced payroll automation designed and developed by Dot Phoenix Solutions.",
};

const VALUES = [
  {
    icon: Scale,
    title: "Balance by Design",
    description:
      "Inspired by Tula, the ancient symbol of equilibrium and justice, every payroll cycle in VETANAM maintains strict double-entry balance with zero floating-point rounding drift.",
  },
  {
    icon: ShieldCheck,
    title: "Security & Compliance First",
    description:
      "From statutory tax rules to HttpOnly JWT session rotation, OAuth 2.0 PKCE, CSRF defense, and human-in-the-loop approvals, trust is engineered directly into the foundation.",
  },
  {
    icon: Sparkles,
    title: "Calm, Controllable Automation",
    description:
      "Dedicated AI audit agents handle repetitive anomaly checks behind the scenes while leaving every final financial approval explicitly in human hands.",
  },
  {
    icon: Target,
    title: "Transparency for Every Employee",
    description:
      "Clear, itemized payslips, YTD summaries, and tax breakdowns empower employees with immediate self-service answers inside the User Portal.",
  },
];

const HIGHLIGHTS = [
  { metric: "100%", label: "Exact integer minor-unit math" },
  { metric: "2 Portals", label: "Dedicated Admin & Employee experiences" },
  { metric: "500+", label: "Workers processed per API batch" },
  { metric: "24/7", label: "Self-service payslip visibility" },
];

const CAPABILITIES = [
  "Automated monthly, semi-monthly, and bi-weekly payroll processing",
  "Flexible salary structures including Basic, HRA, allowances, bonuses, and LOP adjustments",
  "Indian statutory readiness: TDS (New & Old Regime), EPF, ESI, PT, LWF, and Form 16/24Q",
  "Tula-balanced double-entry journal generation for effortless accounting reconciliation",
  "Unified support for full-time employees, contractors, and automated agent workers",
  "Immutable audit trails capturing reviewer identity, timestamps, and approval notes",
];

export default function AboutPage() {
  return (
    <InfoPageShell
      category="Company"
      title="About Us"
      description="VETANAM is a precision payroll platform designed and developed by Dot Phoenix Solutions to bring mathematical balance, statutory compliance, and calm automation to every payday."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-14">
        {/* Story & Mission */}
        <section className="max-w-3xl space-y-4 text-sm leading-relaxed text-slate-600 sm:text-base">
          <h2 className="text-2xl font-bold text-[#0A2540]">
            Why We Built VETANAM
          </h2>
          <p>
            Payroll is the single most important operational promise an
            organization makes to its people. Yet finance and HR teams across
            growing businesses still spend days every month reconciling fragile
            spreadsheets, double-checking statutory tax deductions, and fixing
            avoidable rounding errors.
          </p>
          <p>
            The name <strong className="font-semibold text-[#0A2540]">VETANAM</strong>{" "}
            reflects fair and timely compensation, guided by the{" "}
            <strong className="font-semibold text-[#0A2540]">Tula</strong>{" "}
            (scales of balance). Every ledger entry, tax deduction, and net
            payout is calculated using exact integer minor units so the books
            always balance to the last paisa or cent.
          </p>
        </section>

        {/* Key Metrics */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 text-center"
            >
              <p className="text-2xl font-bold text-[#0B5FFF]">{item.metric}</p>
              <p className="mt-1 text-xs font-medium text-slate-600">
                {item.label}
              </p>
            </div>
          ))}
        </section>

        {/* Core Values */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-[#0A2540]">Our Principles</h2>
          <div className="grid gap-6 sm:grid-cols-2">
            {VALUES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B5FFF]/10 text-[#0B5FFF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#0A2540]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* What We Deliver */}
        <section className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#0A2540]">
            Platform Capabilities at a Glance
          </h2>
          <ul className="mt-5 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
            {CAPABILITIES.map((cap) => (
              <li key={cap} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{cap}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Partner / Builder */}
        <section className="flex flex-col justify-between gap-6 rounded-xl border border-slate-200 bg-[#0A2540] p-8 text-white sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/10">
              <Building2 className="h-5 w-5 text-blue-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                Designed &amp; Developed by Dot Phoenix Solutions
              </h2>
              <p className="mt-1 max-w-xl text-sm text-slate-300">
                Engineered with modern TypeScript, Next.js, PostgreSQL, and
                security-first web standards.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/team"
              className="inline-flex h-10 items-center rounded-lg bg-[#0B5FFF] px-4 text-sm font-semibold text-white hover:bg-[#0042C7]"
            >
              Our Team
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-10 items-center rounded-lg border border-white/25 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </div>
    </InfoPageShell>
  );
}
