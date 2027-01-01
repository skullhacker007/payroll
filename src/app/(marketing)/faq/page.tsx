import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "FAQs | VETANAM",
  description:
    "Comprehensive frequently asked questions covering VETANAM payroll accuracy, double-entry ledgers, statutory taxes, AI audit agents, security, and employee portals.",
};

const FAQ_GROUPS = [
  {
    group: "Getting Started & Portals",
    items: [
      {
        q: "What is the difference between the Admin Portal and the User Portal?",
        a: "The Admin Portal (/admin) is designed for HR, finance, and payroll administrators to run calculations, inspect AI anomaly checks, approve disbursements, manage agents, and review audit logs. The User Portal (/user) is a self-service portal where employees view their own monthly payslips, gross-to-net tax breakdowns, YTD summaries, and masked bank profile details.",
      },
      {
        q: "Can our organization pay both full-time employees and contractors in one run?",
        a: "Yes. Every line item in a payroll batch includes a workerType field (human or agent) and individual taxRateBps / deductionsCents settings, allowing salaried staff, contractors, and automated agent workers to be processed together with accurate per-line math.",
      },
      {
        q: "What pay frequencies does VETANAM support?",
        a: "VETANAM supports monthly, semi-monthly, bi-weekly, and off-cycle bonus or adjustment runs. Each cycle is identified by a clear periodLabel (such as 'January 2027') for clean reporting and audit traceability.",
      },
    ],
  },
  {
    group: "Payroll Precision & Accounting",
    items: [
      {
        q: "How does VETANAM prevent floating-point rounding errors?",
        a: "Every monetary value is stored and processed as an exact integer in the currency's minor unit (paise for INR, cents for USD). Tax rates are represented in basis points (100 bps = 1.00%). This guarantees repeatable, exact arithmetic with zero drift across hundreds of lines.",
      },
      {
        q: "What is a Tula-balanced double-entry ledger?",
        a: "Inspired by Tula (the symbol of balance), every payroll run generates balanced accounting entries where total debits (gross payroll expense) exactly equal total credits (net salaries payable plus tax withholdings and other statutory deductions).",
      },
      {
        q: "How many workers can be processed in a single API batch?",
        a: "A single POST /api/payroll/calculate request validates and processes between 1 and 500 worker lines. Larger organizations can split batches by department, legal entity, or cost center.",
      },
      {
        q: "Can VETANAM handle multi-currency payroll?",
        a: "Yes. Each payroll batch specifies a 3-letter ISO 4217 currency code (e.g., INR, USD, EUR, GBP), keeping minor-unit calculations cleanly isolated per currency.",
      },
    ],
  },
  {
    group: "Statutory Compliance & Tax",
    items: [
      {
        q: "Which Indian statutory deductions are supported?",
        a: "VETANAM is built to support TDS under both the New Tax Regime and Old Tax Regime, EPF (12% employee and employer splits), ESI threshold deductions, state-wise Professional Tax (PT), Labour Welfare Fund (LWF), gratuity accruals, statutory bonus, and full-and-final exit settlements.",
      },
      {
        q: "Does VETANAM generate Form 16 or Form 24Q data?",
        a: "Yes, structured tax deduction totals and YTD earnings summaries are tracked per worker so finance teams can prepare Form 16 certificates, Form 24Q quarterly returns, and UAN-ready ECR summaries accurately.",
      },
      {
        q: "Are approvals and rejections recorded for external audits?",
        a: "Yes. Every approval or rejection submitted via the dashboard or POST /api/payroll/approve records the approvalId, decision (approved or rejected), timestamp, actor identity, and optional reviewer note in the Admin Audit Trail.",
      },
    ],
  },
  {
    group: "AI Agents & Approvals",
    items: [
      {
        q: "Can AI agents approve or transfer money automatically?",
        a: "No. By design, VETANAM enforces strict human-in-the-loop control. AI agents can prepare summaries and flag anomalies (duplicate entries, sudden spikes, unusual tax changes), but an authorized human administrator must explicitly approve every payout before settlement.",
      },
      {
        q: "Is an AI provider required to run core payroll calculations?",
        a: "No. The core payroll calculation engine runs deterministically using integer math with zero external AI dependencies. AI orchestration features activate automatically when an AI provider key is configured (reflected in GET /api/health).",
      },
    ],
  },
  {
    group: "Security, Privacy & Cookies",
    items: [
      {
        q: "How are passwords and login sessions protected?",
        a: "User credentials are validated with strict schemas and sessions are issued as HS256-signed JWT access and refresh tokens stored solely inside HttpOnly, SameSite=Lax cookies so client-side JavaScript cannot read or exfiltrate them.",
      },
      {
        q: "Does VETANAM support Google Single Sign-On (OAuth 2.0)?",
        a: "Yes. VETANAM supports Google OAuth 2.0 using PKCE (Proof Key for Code Exchange with S256 challenge) to protect authorization codes against interception and CSRF attacks.",
      },
      {
        q: "Does VETANAM use advertising or third-party tracking cookies?",
        a: "No. Only strictly necessary HttpOnly authentication and short-lived OAuth PKCE security cookies are used. See our Cookie Policy for the complete list.",
      },
      {
        q: "How do you protect API routes from invalid data or abuse?",
        a: "All API endpoints enforce strict Zod validation (rejecting unknown keys), plain-text input sanitization, CSRF origin checks on mutating requests, and per-route rate limiting.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <InfoPageShell
      category="Resources"
      title="Frequently Asked Questions"
      description="Comprehensive answers about VETANAM's portals, integer minor-unit math, double-entry accounting, Indian & global compliance, AI audit agents, and security controls."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-12">
        {/* Category Jump Links */}
        <div className="flex flex-wrap gap-2">
          {FAQ_GROUPS.map((section) => {
            const id = section.group.toLowerCase().replace(/[^a-z0-9]+/g, "-");
            return (
              <a
                key={section.group}
                href={`#${id}`}
                className="rounded-full border border-slate-200 bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#0B5FFF] hover:text-[#0B5FFF]"
              >
                {section.group}
              </a>
            );
          })}
        </div>

        {FAQ_GROUPS.map((section) => {
          const id = section.group.toLowerCase().replace(/[^a-z0-9]+/g, "-");
          return (
            <section key={section.group} id={id} className="scroll-mt-24">
              <h2 className="text-xl font-bold text-[#0A2540]">
                {section.group}
              </h2>
              <div className="mt-4 space-y-3">
                {section.items.map((item) => (
                  <details
                    key={item.q}
                    className="group rounded-xl border border-slate-200 bg-white px-5 py-4 open:border-blue-200 open:shadow-xs"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#0A2540]">
                      <span>{item.q}</span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180 group-open:text-[#0B5FFF]" />
                    </summary>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          );
        })}

        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 text-center sm:p-8">
          <h3 className="text-base font-semibold text-[#0A2540]">
            Need more help?
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Explore our full Documentation, Help Center, or reach out to our
            support team directly.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/docs"
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-[#0A2540] hover:border-[#0B5FFF] hover:text-[#0B5FFF]"
            >
              Documentation
            </Link>
            <Link
              href="/help"
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-[#0A2540] hover:border-[#0B5FFF] hover:text-[#0B5FFF]"
            >
              Help Center
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-10 items-center rounded-lg bg-[#0B5FFF] px-4 text-sm font-semibold text-white hover:bg-[#0042C7]"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </InfoPageShell>
  );
}
