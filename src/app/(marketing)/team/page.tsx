import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Code2,
  Palette,
  Scale,
  Shield,
  Users,
} from "lucide-react";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "Our Team | VETANAM",
  description:
    "Meet the cross-functional engineering, compliance, security, and product teams at Dot Phoenix Solutions building VETANAM.",
};

const TEAM_GROUPS = [
  {
    icon: Code2,
    name: "Payroll Engineering",
    focus: "Core Calculation & Platform Reliability",
    description:
      "Builds the exact integer minor-unit payroll engine, double-entry journal invariants, Zod-validated REST APIs, PostgreSQL schemas, and responsive Next.js portals.",
    responsibilities: [
      "Deterministic gross-to-net calculation pipeline",
      "Batch payroll processing & reconciliation APIs",
      "Database schema integrity & zero-downtime migrations",
    ],
  },
  {
    icon: Scale,
    name: "Compliance & Tax",
    focus: "Statutory Precision",
    description:
      "Translates evolving Indian and global tax regulations into transparent, auditable payroll rules so finance teams stay compliant every cycle.",
    responsibilities: [
      "TDS New & Old Tax Regime slab rules",
      "EPF, ESI, Professional Tax & LWF configurations",
      "Form 16 / 24Q and audit-trail documentation standards",
    ],
  },
  {
    icon: Shield,
    name: "Security & Trust",
    focus: "Data Protection & Auth Architecture",
    description:
      "Hardens every boundary across cookies, OAuth 2.0 PKCE flows, CSRF defenses, rate limiting, and role-based access control.",
    responsibilities: [
      "HttpOnly HS256 JWT access & refresh rotation",
      "Google OAuth 2.0 + PKCE (S256) verification",
      "Input sanitization & vulnerability response",
    ],
  },
  {
    icon: Palette,
    name: "Product & Design",
    focus: "Calm Financial Interfaces",
    description:
      "Shapes accessible, high-clarity workflows so administrators finish payroll faster and employees understand every payslip line effortlessly.",
    responsibilities: [
      "Admin payroll run & approval UX",
      "Employee self-service payslip clarity",
      "Responsive desktop, tablet, and mobile layouts",
    ],
  },
];

const CULTURE_PILLARS = [
  {
    title: "Correctness over Shortcuts",
    body: "We prefer simple, verifiable math and explicit human approvals over fragile magic.",
  },
  {
    title: "Security by Default",
    body: "Every endpoint, cookie, and input schema is designed as if real paychecks depend on it — because they do.",
  },
  {
    title: "Clear Documentation",
    body: "Good software explains itself. We invest in thorough guides, transparent APIs, and honest error messages.",
  },
];

export default function TeamPage() {
  return (
    <InfoPageShell
      category="Company"
      title="Our Team"
      description="VETANAM is designed and developed by a dedicated cross-functional team at Dot Phoenix Solutions focused on balanced, trustworthy payroll software."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-14">
        {/* Intro */}
        <section className="max-w-3xl space-y-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          <div className="flex items-center gap-2.5 text-[#0A2540]">
            <Users className="h-5 w-5 text-[#0B5FFF]" />
            <h2 className="text-2xl font-bold">Cross-Functional by Design</h2>
          </div>
          <p>
            Payroll touches accounting, taxation, security, and everyday
            employee trust all at once. Our team brings those disciplines
            together under one roof so product decisions stay balanced from
            backend integer math to the final payslip PDF.
          </p>
        </section>

        {/* Functional Teams */}
        <section className="grid gap-6 md:grid-cols-2">
          {TEAM_GROUPS.map((group) => {
            const Icon = group.icon;
            return (
              <div
                key={group.name}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B5FFF]/10 text-[#0B5FFF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-[#0A2540]">
                      {group.name}
                    </h3>
                    <p className="text-xs font-medium uppercase tracking-wider text-[#0B5FFF]">
                      {group.focus}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-slate-600">
                  {group.description}
                </p>
                <ul className="mt-4 space-y-2 pt-1 text-xs text-slate-700">
                  {group.responsibilities.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>

        {/* Culture */}
        <section className="space-y-5">
          <h2 className="text-2xl font-bold text-[#0A2540]">How We Work</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            {CULTURE_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5"
              >
                <h3 className="text-sm font-semibold text-[#0A2540]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Join CTA */}
        <section className="rounded-xl border border-slate-200 bg-[#0A2540] p-8 text-white sm:flex sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold">Interested in joining us?</h2>
            <p className="mt-1 text-sm text-slate-300">
              Explore open roles across engineering, compliance, security, and
              design.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3 sm:mt-0">
            <Link
              href="/careers"
              className="inline-flex h-10 items-center rounded-lg bg-[#0B5FFF] px-4 text-sm font-semibold text-white hover:bg-[#0042C7]"
            >
              View Open Roles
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
