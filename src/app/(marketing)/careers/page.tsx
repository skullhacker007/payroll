import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Compass,
  MapPin,
} from "lucide-react";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "Careers | VETANAM",
  description:
    "Explore open roles, engineering culture, hiring process, and benefits at VETANAM.",
};

const BENEFITS = [
  "Remote-friendly engineering and product culture across India",
  "High ownership over core financial, ledger, and compliance systems",
  "Modern stack: TypeScript, Next.js, React, Tailwind CSS, Drizzle ORM, PostgreSQL",
  "Annual learning, books, and certification stipend",
  "Flexible working hours built around deep work and async communication",
  "Transparent compensation structures and growth milestones",
];

const HIRING_PROCESS = [
  {
    step: "01",
    title: "Application & Portfolio Review",
    body: "Share your background, GitHub/portfolio, or domain experience with our team.",
  },
  {
    step: "02",
    title: "Intro Conversation (30 min)",
    body: "A relaxed chat covering the role, VETANAM's mission, and your career goals.",
  },
  {
    step: "03",
    title: "Practical Working Session",
    body: "A focused, real-world problem mirroring day-to-day engineering, design, or compliance work — no trick puzzles.",
  },
  {
    step: "04",
    title: "Final Alignment & Offer",
    body: "Meet leadership, align on expectations and start date, and receive a clear, transparent offer.",
  },
];

const OPEN_ROLES = [
  {
    title: "Senior Full-Stack Engineer (Payroll Core)",
    team: "Engineering",
    location: "Remote / India",
    type: "Full-time",
    summary:
      "Own integer minor-unit calculation engines, double-entry ledger APIs, PostgreSQL schemas, and Next.js admin workflows.",
  },
  {
    title: "Payroll Compliance Specialist (India)",
    team: "Tax & Regulatory",
    location: "Hyderabad / Hybrid",
    type: "Full-time",
    summary:
      "Maintain TDS (New & Old Regime), EPF, ESI, PT, LWF, and Form 16/24Q specifications alongside engineering.",
  },
  {
    title: "Product Designer (Fintech Systems)",
    team: "Design",
    location: "Remote / India",
    type: "Full-time",
    summary:
      "Design calm, accessible payroll runs, audit dashboards, and crystal-clear employee payslip experiences.",
  },
  {
    title: "Security & Platform Engineer",
    team: "Infrastructure",
    location: "Remote / India",
    type: "Full-time",
    summary:
      "Strengthen JWT/OAuth 2.0 PKCE security, CSRF defenses, observability, CI/CD checks, and database reliability.",
  },
  {
    title: "Customer Success & Onboarding Lead",
    team: "Operations",
    location: "Remote / India",
    type: "Full-time",
    summary:
      "Guide finance and HR teams through workspace setup, parallel payroll testing, and ongoing compliance questions.",
  },
];

export default function CareersPage() {
  return (
    <InfoPageShell
      category="Company"
      title="Careers"
      description="Join us in building reliable, Tula-balanced payroll infrastructure for modern teams. We value precision, curiosity, clear writing, and respectful collaboration."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-14">
        {/* Benefits */}
        <section className="space-y-5">
          <h2 className="text-2xl font-bold text-[#0A2540]">
            Benefits &amp; Working Style
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {BENEFITS.map((perk) => (
              <div
                key={perk}
                className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-sm text-slate-700"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{perk}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Open Roles */}
        <section className="space-y-5">
          <h2 className="text-2xl font-bold text-[#0A2540]">Open Positions</h2>
          <div className="space-y-4">
            {OPEN_ROLES.map((role) => (
              <div
                key={role.title}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-blue-200 sm:flex-row sm:items-center"
              >
                <div className="max-w-2xl">
                  <h3 className="text-base font-semibold text-[#0A2540]">
                    {role.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {role.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5" />
                      {role.team}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {role.location}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                      {role.type}
                    </span>
                  </div>
                </div>
                <Link
                  href="/contact"
                  className="inline-flex h-10 w-fit shrink-0 items-center gap-1.5 rounded-lg bg-[#0B5FFF] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0042C7]"
                >
                  Apply Now
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Hiring Process */}
        <section className="space-y-5">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 text-[#0B5FFF]" />
            <h2 className="text-2xl font-bold text-[#0A2540]">
              Our Hiring Process
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HIRING_PROCESS.map((stage) => (
              <div
                key={stage.step}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5"
              >
                <span className="font-mono text-xs font-bold text-[#0B5FFF]">
                  {stage.step}
                </span>
                <h3 className="mt-2 text-sm font-semibold text-[#0A2540]">
                  {stage.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {stage.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* General Application */}
        <section className="rounded-xl border border-blue-100 bg-blue-50/50 p-6 sm:flex sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0A2540]">
              Don&apos;t see an exact match?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              We&apos;re always glad to meet thoughtful engineers, designers, and
              payroll experts. Send us a note anytime.
            </p>
          </div>
          <Link
            href="/contact"
            className="mt-4 inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-[#0A2540] hover:border-[#0B5FFF] hover:text-[#0B5FFF] sm:mt-0"
          >
            Get in Touch
          </Link>
        </section>
      </div>
    </InfoPageShell>
  );
}
