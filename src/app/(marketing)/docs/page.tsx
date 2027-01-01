import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Calculator,
  CheckCircle2,
  FileSpreadsheet,
  KeyRound,
  Layers,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "Documentation | VETANAM",
  description:
    "Comprehensive product, architecture, accounting, compliance, and security documentation for VETANAM payroll.",
};

const TOC = [
  { id: "overview", label: "Platform Overview" },
  { id: "quickstart", label: "Quickstart Guide" },
  { id: "roles", label: "Roles & Access" },
  { id: "payroll-engine", label: "Payroll Engine & Math" },
  { id: "ledger", label: "Double-Entry Ledger" },
  { id: "statutory", label: "Statutory Compliance" },
  { id: "ai-agents", label: "AI Audit Agents" },
  { id: "security", label: "Security Architecture" },
];

const QUICKSTART_STEPS = [
  {
    step: "01",
    title: "Select Your Portal & Authenticate",
    body: "Employees sign in through /login to review monthly payslips, YTD tax summaries, and masked bank profile details. Authorized administrators authenticate via a private, passkey-protected access link issued by your organization's security team.",
  },
  {
    step: "02",
    title: "Define Worker Profiles & Salary Structures",
    body: "Add full-time employees, contractors, or automated agent workers with unique identifiers (workerId), currency codes (ISO 4217, e.g., INR or USD), base gross pay in minor units, and tax rates in basis points (bps). Structures support Basic, HRA, Special Allowance, variable bonuses, overtime, reimbursements, and LOP adjustments.",
  },
  {
    step: "03",
    title: "Run Draft Calculation & Ledger Preview",
    body: "Trigger a payroll calculation from the Admin Runs dashboard or via POST /api/payroll/calculate. VETANAM computes gross-to-net totals, statutory tax deductions, and voluntary deductions using exact integer math, returning a balanced double-entry journal entry before any money moves.",
  },
  {
    step: "04",
    title: "Review AI Audit Checks & Approve",
    body: "Before final sign-off, automated audit agents scan for duplicate worker IDs, sudden compensation spikes, missing tax configurations, or negative net pay. An authorized administrator must explicitly approve or reject each pending item via the dashboard or POST /api/payroll/approve.",
  },
  {
    step: "05",
    title: "Disburse Payouts & Publish Payslips",
    body: "Once approved, payroll runs transition to settled status with immutable audit logs recording the reviewer identity, timestamp, and optional reviewer note. Itemized payslips become immediately available in the Employee Self-Service portal.",
  },
];

const ROLES_TABLE = [
  {
    role: "Administrator",
    portal: "/admin",
    capabilities:
      "Create and run payroll cycles, manage registered AI agents, inspect anomaly alerts, approve or reject disbursements, review immutable audit logs, and view organization-wide totals.",
  },
  {
    role: "Employee / User",
    portal: "/user",
    capabilities:
      "View personal monthly and semi-monthly payslips, inspect itemized earnings and tax deductions, check YTD compensation summaries, and verify masked direct-deposit bank details.",
  },
];

const STATUTORY_ITEMS = [
  {
    name: "TDS (Tax Deducted at Source)",
    detail:
      "Supports both New Tax Regime and Old Tax Regime slab projections, investment declaration tracking, monthly TDS withholding, and annual Form 16 / 24Q readiness.",
  },
  {
    name: "EPF (Employees' Provident Fund)",
    detail:
      "Calculates balanced 12% employee and employer contribution splits with wage-ceiling rules and UAN-ready ECR summary exports.",
  },
  {
    name: "ESI (Employees' State Insurance)",
    detail:
      "Applies threshold-based employee and employer contribution percentages automatically for eligible pay brackets.",
  },
  {
    name: "Professional Tax (PT)",
    detail:
      "State-wise slab mapping supporting jurisdictions including Maharashtra, Karnataka, Telangana, Tamil Nadu, and West Bengal.",
  },
  {
    name: "LWF (Labour Welfare Fund)",
    detail:
      "Configurable semi-annual and annual state-level employer and employee deductions aligned with statutory calendars.",
  },
  {
    name: "Gratuity, Bonus & F&F Settlement",
    detail:
      "Tracks leave encashment, statutory bonus accruals, salary advance recoveries, and full-and-final exit settlements.",
  },
];

export default function DocumentationPage() {
  return (
    <InfoPageShell
      category="Resources"
      title="Documentation"
      description="Complete product and technical guide for configuring, calculating, auditing, and securing payroll on VETANAM. Covers workflows, integer accounting rules, statutory compliance, AI agents, and authentication."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-14">
        {/* Table of Contents */}
        <nav
          aria-label="On this page"
          className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            On this page
          </p>
          <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {TOC.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="text-slate-700 transition-colors hover:text-[#0B5FFF] hover:underline"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Overview */}
        <section id="overview" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[#0B5FFF]" />
            <h2 className="text-2xl font-bold text-[#0A2540]">
              Platform Overview
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            VETANAM is a precision payroll automation platform inspired by{" "}
            <strong className="font-semibold text-[#0A2540]">Tula</strong> — the
            symbol of balance. It unifies payroll calculation, statutory
            compliance, double-entry accounting, AI-assisted anomaly auditing,
            and employee self-service into a single secure web application.
          </p>
          <div className="grid gap-4 pt-2 sm:grid-cols-3">
            {[
              {
                label: "Arithmetic Model",
                value: "Integer Minor Units",
                note: "Cents / paise — zero floating-point drift",
              },
              {
                label: "Tax Representation",
                value: "Basis Points (bps)",
                note: "100 bps = 1.00% (0 to 6000 bps range)",
              },
              {
                label: "Approval Policy",
                value: "Human-in-the-Loop",
                note: "Explicit admin sign-off before settlement",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <p className="text-xs font-medium text-slate-500">
                  {stat.label}
                </p>
                <p className="mt-1 text-base font-bold text-[#0A2540]">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{stat.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Quickstart */}
        <section id="quickstart" className="scroll-mt-24 space-y-5">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-[#0B5FFF]" />
            <h2 className="text-2xl font-bold text-[#0A2540]">
              Quickstart Guide
            </h2>
          </div>
          <p className="text-sm text-slate-600">
            Follow these five steps to run an end-to-end Tula-balanced payroll
            cycle from initial sign-in to published employee payslips.
          </p>
          <div className="space-y-4">
            {QUICKSTART_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-white p-5 sm:flex sm:items-start sm:gap-5"
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B5FFF]/10 font-mono text-xs font-bold text-[#0B5FFF]">
                  {item.step}
                </span>
                <div className="mt-3 sm:mt-0">
                  <h3 className="text-base font-semibold text-[#0A2540]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {item.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Roles */}
        <section id="roles" className="scroll-mt-24 space-y-4">
          <h2 className="text-2xl font-bold text-[#0A2540]">
            Roles &amp; Access Control
          </h2>
          <p className="text-sm text-slate-600">
            VETANAM enforces role-based access control on both page routes and
            API handlers so employees only see their own records while
            administrators control payroll operations.
          </p>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Portal Route</th>
                    <th className="px-4 py-3">Permissions &amp; Scope</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-xs text-slate-600">
                  {ROLES_TABLE.map((row) => (
                    <tr key={row.role}>
                      <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[#0A2540]">
                        {row.role}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[#0B5FFF]">
                        {row.portal}
                      </td>
                      <td className="px-4 py-3.5 leading-relaxed">
                        {row.capabilities}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Payroll Engine */}
        <section id="payroll-engine" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <Calculator className="h-5 w-5 text-[#0B5FFF]" />
            <h2 className="text-2xl font-bold text-[#0A2540]">
              Payroll Engine &amp; Integer Minor-Unit Math
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            Standard IEEE-754 floating-point numbers introduce subtle rounding
            errors (for example,{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              0.1 + 0.2 = 0.30000000000000004
            </code>
            ). In payroll, a single cent of drift breaks ledger reconciliation.
            VETANAM stores and computes every amount as a strict integer in the
            currency&apos;s smallest unit:
          </p>
          <pre className="overflow-x-auto rounded-xl bg-[#0A2540] p-5 font-mono text-xs leading-relaxed text-slate-100">
{`// Example calculation for a single payroll line
grossCents      = 12_000_000   // ₹1,20,000.00
taxRateBps      = 1_000        // 10.00% (100 bps = 1%)
deductionsCents = 180_000      // ₹1,800.00 (EPF / PT / other)

taxCents = Math.round((grossCents * taxRateBps) / 10_000)
         = 1_200_000           // ₹12,000.00

netCents = grossCents - taxCents - deductionsCents
         = 10_620_000          // ₹1,06,200.00`}
          </pre>
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              <strong>Input guardrails:</strong> All line items are validated
              with strict Zod schemas allowing up to 500 workers per batch,
              non-negative integers up to{" "}
              <code className="font-mono">1,000,000,000</code> minor units per
              line, and tax rates between <code className="font-mono">0</code>{" "}
              and <code className="font-mono">6000</code> basis points (0%–60%).
            </p>
          </div>
        </section>

        {/* Double-Entry Ledger */}
        <section id="ledger" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-[#0B5FFF]" />
            <h2 className="text-2xl font-bold text-[#0A2540]">
              Tula-Balanced Double-Entry Ledger
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            Every calculated payroll cycle produces balanced debit and credit
            journal entries verifying the core accounting equation:{" "}
            <strong className="font-semibold text-[#0A2540]">
              Total Debits = Total Credits
            </strong>
            .
          </p>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#F8FAFC] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Account</th>
                    <th className="px-4 py-3">Entry Type</th>
                    <th className="px-4 py-3">Example Amount</th>
                    <th className="px-4 py-3">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                  <tr>
                    <td className="px-4 py-3 font-medium text-[#0A2540]">
                      Payroll Expense
                    </td>
                    <td className="px-4 py-3 font-mono text-emerald-700">
                      DEBIT
                    </td>
                    <td className="px-4 py-3 font-mono">₹1,20,000.00</td>
                    <td className="px-4 py-3">Gross compensation obligation</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-[#0A2540]">
                      Net Salaries Payable
                    </td>
                    <td className="px-4 py-3 font-mono text-blue-700">
                      CREDIT
                    </td>
                    <td className="px-4 py-3 font-mono">₹1,06,200.00</td>
                    <td className="px-4 py-3">Direct deposit payout liability</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-[#0A2540]">
                      Tax Withholding Payable
                    </td>
                    <td className="px-4 py-3 font-mono text-blue-700">
                      CREDIT
                    </td>
                    <td className="px-4 py-3 font-mono">₹12,000.00</td>
                    <td className="px-4 py-3">Statutory TDS payable</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-[#0A2540]">
                      Deductions &amp; Statutory Payable
                    </td>
                    <td className="px-4 py-3 font-mono text-blue-700">
                      CREDIT
                    </td>
                    <td className="px-4 py-3 font-mono">₹1,800.00</td>
                    <td className="px-4 py-3">EPF / PT / other deductions</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Statutory */}
        <section id="statutory" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#0B5FFF]" />
            <h2 className="text-2xl font-bold text-[#0A2540]">
              Statutory Compliance Coverage
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {STATUTORY_ITEMS.map((item) => (
              <div
                key={item.name}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5"
              >
                <h3 className="text-sm font-semibold text-[#0A2540]">
                  {item.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* AI Agents */}
        <section id="ai-agents" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <Bot className="h-5 w-5 text-[#0B5FFF]" />
            <h2 className="text-2xl font-bold text-[#0A2540]">
              AI Audit &amp; Orchestration Agents
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            VETANAM includes a modular agent registry accessible via{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              /admin/agents
            </code>{" "}
            and{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              /api/agents
            </code>
            . Agents inspect payroll batches for anomalies, unusual tax-rate
            changes, or duplicate disbursements and surface structured
            recommendations for human review. Agents never disburse funds
            autonomously.
          </p>
        </section>

        {/* Security */}
        <section id="security" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-[#0B5FFF]" />
            <h2 className="text-2xl font-bold text-[#0A2540]">
              Security Architecture
            </h2>
          </div>
          <ul className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
            {[
              "HS256 JWT access & refresh tokens stored in HttpOnly, SameSite=Lax cookies",
              "Google OAuth 2.0 federated sign-in with PKCE (S256 code challenge)",
              "CSRF origin verification on all state-changing API endpoints",
              "Per-route request rate limiting against brute-force and abuse",
              "Strict Zod schema validation and plain-text sanitization on all inputs",
              "Immutable audit log entries for approvals, rejections, and run changes",
            ].map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-4"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Footer CTA */}
        <section className="rounded-xl border border-blue-100 bg-blue-50/50 p-6 sm:flex sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Terminal className="mt-0.5 h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <div>
              <h2 className="text-base font-semibold text-[#0A2540]">
                Ready to integrate via REST API?
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Inspect every endpoint, request payload, response shape, and
                error code in our API Reference.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 sm:mt-0">
            <Link
              href="/api-reference"
              className="inline-flex h-10 items-center rounded-lg bg-[#0B5FFF] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0042C7]"
            >
              API Reference
            </Link>
            <Link
              href="/help"
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-[#0A2540] transition-colors hover:border-[#0B5FFF] hover:text-[#0B5FFF]"
            >
              Help Center
            </Link>
          </div>
        </section>
      </div>
    </InfoPageShell>
  );
}
