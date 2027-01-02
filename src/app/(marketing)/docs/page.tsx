import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Calculator,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  KeyRound,
  Layers,
  Lock,
  ShieldCheck,
  Terminal,
  Users,
  Workflow,
} from "lucide-react";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "Documentation | VETANAM",
  description:
    "Single, pin-to-pin reference for employees and developers covering portals, roles, exact payroll & tax formulas, 7 database schemas, API routes, security architecture, and operations.",
};

const TOC = [
  { id: "overview", label: "Platform Overview" },
  { id: "roles", label: "Roles & Portals" },
  { id: "quickstart", label: "Employee & Ops Guide" },
  { id: "architecture", label: "Developer Architecture" },
  { id: "database", label: "Database Schemas" },
  { id: "formulas", label: "Payroll & Tax Formulas" },
  { id: "ledger", label: "Double-Entry Ledger" },
  { id: "approvals", label: "Approval State Machine" },
  { id: "api-map", label: "API Route Map" },
  { id: "security", label: "Security & Secrets" },
  { id: "ai-agents", label: "AI Audit Agents" },
  { id: "operations", label: "Run, Test & Deploy" },
];

const ROLES_TABLE = [
  {
    role: "Administrator",
    portal: "/admin",
    login: "Private access link",
    capabilities:
      "Full control over payroll runs, double-entry ledger, AI agents, clients, finance, investments, company assets, recruitment, leave approvals, and immutable audit logs.",
  },
  {
    role: "HR Manager",
    portal: "/hr",
    login: "Private access link",
    capabilities:
      "Manages employee records, leave requests, assets, and workforce summaries. Owner-only treasury, profit, and client retainer values are redacted server-side.",
  },
  {
    role: "Employee",
    portal: "/user",
    login: "/login",
    capabilities:
      "Self-service access to monthly payslips, salary hike history, Tax & Form 16, insurance & nominees, leave, team & assets, perks, lifecycle milestones, and masked bank profile.",
  },
];

const EMPLOYEE_STEPS = [
  {
    step: "01",
    title: "Sign in to your portal",
    body: "Employees sign in normally at /login with email verification (OTP) and a strong password. Administrator and HR Manager portals use private, noindex access links. Google SSO is currently disabled.",
  },
  {
    step: "02",
    title: "Verify profile, nominees & bank details",
    body: "Check your legal name, masked bank account, PAN/UAN details, covered family members, and statutory nominee shares (each scheme must total 100%).",
  },
  {
    step: "03",
    title: "Track salary, payslips & Form 16",
    body: "Filter by Indian Financial Year (April to March) to review monthly gross, Basic, HRA, Special Allowance, EPF, ESI, Professional Tax, TDS, and exact net take-home pay.",
  },
  {
    step: "04",
    title: "Request leave & monitor lifecycle",
    body: "Submit Earned, Sick, or Casual leave requests for HR or Admin review, check holidays and assigned company assets, and review onboarding or exit settlement checklists.",
  },
];

const OPS_STEPS = [
  {
    step: "01",
    title: "Maintain source inputs once",
    body: "Store base values only in their single source table: worker compensation, client links, FY statutory parameters, tax slabs, investments, and assets. Never duplicate calculated totals.",
  },
  {
    step: "02",
    title: "Calculate draft payroll run",
    body: "Use /admin/runs or POST /api/payroll/calculate. Every amount is computed in integer paise using DB-loaded FY rules, emitting a balanced debit/credit journal preview.",
  },
  {
    step: "03",
    title: "Audit & single-decision approval",
    body: "AI agents flag anomalies but never disburse money. An admin approves or rejects each pending item once via /admin or /api/payroll/approve (or /api/admin/approvals/[id]).",
  },
  {
    step: "04",
    title: "Finalize, log & publish",
    body: "Approving a finalize_payroll_run item marks the run approved, records an audit log with actor and timestamp, and publishes itemized payslips to the employee portal.",
  },
];

const SCHEMA_TABLE = [
  {
    schema: "core",
    tables: "organizations, workers, app_users, audit_logs",
    purpose: "Organization scope, human & agent workers, user accounts, and immutable audit trail.",
  },
  {
    schema: "payroll",
    tables: "payroll_runs, payslips, ledger_entries, agent_approvals",
    purpose: "Pay cycles, itemized payslips, balanced double-entry journal lines, and approval gates.",
  },
  {
    schema: "tax",
    tables: "statutory_parameters, tax_slabs, statutory_deadlines, tax_calendar_entries",
    purpose: "Versioned FY statutory rates, progressive income-tax slabs, and filing calendars.",
  },
  {
    schema: "employee",
    tables:
      "employee_profiles, insurance_policies, family_members, nominees, salary_revisions, lifecycle_milestones, onboarding_items, employee_documents, worker_assets, employee_rewards, team_links, tds_quarter_filings",
    purpose: "Complete employee self-service profile, benefits, documents, assets, perks, and TDS filings.",
  },
  {
    schema: "hr",
    tables: "job_requisitions, candidates, clients, leave_requests, salary_bands, engagement_types",
    purpose: "Hiring pipeline, client accounts, leave workflow, and reference configuration.",
  },
  {
    schema: "finance",
    tables: "company_investments, company_assets, finance_entries",
    purpose: "Capital investments, computer/movable/immovable assets, and company income/expense ledger.",
  },
  {
    schema: "agents",
    tables: "agent_blueprints",
    purpose: "AI agent configuration, autonomy level, model identifier, and budget limits.",
  },
];

const TAX_SLABS_FY2627 = [
  { range: "Up to ₹4,00,000", rate: "0%" },
  { range: "₹4,00,001 – ₹8,00,000", rate: "5%" },
  { range: "₹8,00,001 – ₹12,00,000", rate: "10%" },
  { range: "₹12,00,001 – ₹16,00,000", rate: "15%" },
  { range: "₹16,00,001 – ₹20,00,000", rate: "20%" },
  { range: "₹20,00,001 – ₹24,00,000", rate: "25%" },
  { range: "Above ₹24,00,000", rate: "30%" },
];

const STORE_VS_COMPUTE = [
  {
    stored: "tax.statutory_parameters & tax.tax_slabs",
    computed: "Monthly TDS, effective TDS bps, Section 87A rebate, marginal relief, cess, Form 16",
  },
  {
    stored: "core.workers.compensationCents & client link",
    computed: "Basic, HRA, Special Allowance, EPF/EPS/Admin+EDLI, ESI eligibility, Net Pay",
  },
  {
    stored: "hr.clients & linked workers",
    computed: "Active employee counts, salary range buckets, monthly retainer totals",
  },
  {
    stored: "employee.family_members",
    computed: "Insurance policy covered member count",
  },
  {
    stored: "core.workers (org, dept, role)",
    computed: "Team hierarchy and peer links (derived at read time)",
  },
  {
    stored: "finance entries, investments, assets",
    computed: "Revenue, expenditure, margin, profit, net account balance, capital rollover",
  },
];

const API_GROUPS = [
  {
    route: "/api/auth/*",
    auth: "Public / Cookie / CSRF",
    notes:
      "login, register, logout, me, refresh, otp/send, otp/verify, dev-only triggers (404 outside development). Google OAuth routes return 403 (disabled).",
  },
  {
    route: "/api/admin/dashboard",
    auth: "Admin",
    notes: "Full organization snapshot including finance, assets, clients, payroll runs, and audit logs.",
  },
  {
    route: "/api/admin/employees, /assets, /leaves",
    auth: "HR or Admin",
    notes: "CRUD with UUID validation, org scoping, rate limiting, and audit logging.",
  },
  {
    route: "/api/admin/clients, /finance, /investments, /candidates, /requisitions",
    auth: "Admin only",
    notes: "Owner-level financial, client, and hiring operations. Strict Zod .strict() schemas block mass assignment.",
  },
  {
    route: "/api/admin/approvals/[id] & /api/payroll/approve",
    auth: "Admin only",
    notes: "Single-decision transition (pending → approved/rejected, 409 on repeat). Syncs payroll_runs.status on finalize_payroll_run.",
  },
  {
    route: "/api/payroll/calculate",
    auth: "Admin only",
    notes: "Deterministic integer-paise calculation returning payslips, balanced ledger entries, and isBalanced flag.",
  },
  {
    route: "/api/hr/dashboard",
    auth: "HR or Admin",
    notes: "Redacts owner treasury, profit, and client retainer totals before responding.",
  },
  {
    route: "/api/agents",
    auth: "Admin only",
    notes: "Read registered agent blueprints and validate new agent specs.",
  },
  {
    route: "/api/health",
    auth: "Public",
    notes: "Service status with database and AI provider configuration flags (no secrets).",
  },
];

const SECURITY_ITEMS = [
  "scrypt password hashing with random salt, hex/non-empty hash validation, and constant-time timingSafeEqual verification.",
  "RFC 7519 HS256 JWT access (15 min) and refresh (7 day) tokens in HttpOnly, SameSite=Lax, Secure (production) cookies with JTI revocation and rotation.",
  "Production fail-closed secrets: JWT_SECRET, JWT_REFRESH_SECRET, and OAuth/session secrets require 32+ characters; ADMIN_LOGIN_SLUG and ADMIN_ACCESS_KEY require 12+ characters.",
  "Same-origin CSRF checks on all state-changing API routes (POST, PATCH, DELETE).",
  "Sliding-window rate limiting per IP/email with automatic expired-bucket pruning.",
  "Strict Zod .strict() validation, UUID route-param checks, plain-text sanitization, and safe internal redirect allowlisting.",
  "Parameterized Drizzle ORM queries only — zero raw SQL interpolation or dangerous HTML injection.",
  "HTTP hardening: strict CSP, HSTS, X-Frame-Options: DENY, nosniff, COOP/CORP, Referrer-Policy, and no-store on auth/admin routes.",
  "OAuth placeholder passwords use crypto.randomBytes(32), never Math.random().",
];

const ENV_VARS = [
  { name: "DATABASE_URL", req: "Required (prod)", note: "PostgreSQL connection string" },
  { name: "NEXT_PUBLIC_APP_URL", req: "Required", note: "Canonical app origin (no secrets)" },
  { name: "JWT_SECRET", req: "Required (32+ chars)", note: "Access token HS256 signing key" },
  { name: "JWT_REFRESH_SECRET", req: "Required (32+ chars)", note: "Refresh token HS256 signing key" },
  { name: "AUTH_SECRET", req: "Optional (32+ chars)", note: "Fallback signing secret if set" },
  { name: "ADMIN_LOGIN_SLUG", req: "Required (12+ chars)", note: "Secret path segment for private admin access link" },
  { name: "ADMIN_ACCESS_KEY", req: "Required (12+ chars)", note: "Secondary admin sign-in passkey" },
  { name: "OTP_SECRET", req: "Recommended", note: "HMAC secret for email OTP hashing" },
  { name: "GOOGLE_GENERATIVE_AI_API_KEY", req: "Optional", note: "Enables Gemini-powered agent runs" },
  { name: "DEV_SEED_*_PASSWORD", req: "Dev only", note: "Local seed passwords; never hardcoded in source" },
];

export default function DocumentationPage() {
  return (
    <InfoPageShell
      category="Resources"
      title="VETANAM Complete Documentation"
      description="One pin-to-pin living manual for employees, HR, administrators, and developers. Designed so anyone joining today—or 100 years from now—can understand every rule, formula, table, API, and security boundary from a single source."
      updatedAt="January 2, 2027"
    >
      <div className="space-y-14">
        {/* Table of Contents */}
        <nav
          aria-label="On this page"
          className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Jump to section
          </p>
          <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {TOC.map((item) => (
              <li key={item.id} className="min-w-0">
                <a
                  href={`#${item.id}`}
                  className="inline-flex min-h-9 items-center text-slate-700 transition-colors hover:text-[#0B5FFF] hover:underline"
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
            <BookOpen className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              Platform Overview
            </h2>
          </div>
          <p className="text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
            VETANAM (symbolized by{" "}
            <strong className="font-semibold text-[#0A2540]">Tula</strong>, the
            scale of balance) is an enterprise payroll, compliance, HR, finance,
            and employee self-service platform built by{" "}
            <strong className="font-semibold text-[#0A2540]">
              Dot Phoenix Solutions
            </strong>
            . Every number follows one golden rule:{" "}
            <strong className="font-semibold text-[#0A2540]">
              store each source input once, compute every derived value from
              shared pure formulas, and use integer paise everywhere.
            </strong>
          </p>
          <div className="grid gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Money Precision",
                value: "Integer Paise",
                note: "₹1 = 100 paise, zero float drift",
              },
              {
                label: "Tax Rates",
                value: "Basis Points (bps)",
                note: "100 bps = 1.00% (0–6000 bps)",
              },
              {
                label: "Database Layout",
                value: "7 pgSchemas",
                note: "Single PostgreSQL source of truth",
              },
              {
                label: "Disbursement Rule",
                value: "Human Sign-Off",
                note: "Single-decision pending → final gate",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="min-w-0 rounded-xl border border-slate-200 bg-white p-4"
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

        {/* Roles & Portals */}
        <section id="roles" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              Roles &amp; Portals
            </h2>
          </div>
          <p className="text-pretty text-sm text-slate-600">
            Access is enforced server-side on both page layouts and API routes.
            Unauthorized requests return 404 on protected portal pages and
            401/403 on API endpoints.
          </p>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Portal</th>
                    <th className="px-4 py-3">Sign-In Route</th>
                    <th className="px-4 py-3">Scope &amp; Permissions</th>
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
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-slate-700">
                        {row.login}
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

        {/* Employee & Ops Quickstart */}
        <section id="quickstart" className="scroll-mt-24 space-y-6">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              Step-by-Step Guide (Employees &amp; Operations)
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="min-w-0 space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#0A2540]">
                For Employees
              </h3>
              {EMPLOYEE_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B5FFF]/10 font-mono text-xs font-bold text-[#0B5FFF]">
                    {item.step}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-[#0A2540]">
                      {item.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {item.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="min-w-0 space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#0A2540]">
                For Admin &amp; HR Ops
              </h3>
              {OPS_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0A2540]/10 font-mono text-xs font-bold text-[#0A2540]">
                    {item.step}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-[#0A2540]">
                      {item.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {item.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Developer Architecture */}
        <section id="architecture" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              Developer Architecture &amp; Source Map
            </h2>
          </div>
          <p className="text-pretty text-sm text-slate-600">
            Built with Next.js 16 (App Router + Turbopack), React 19, TypeScript
            strict, Tailwind CSS 4, Zod 4, Drizzle ORM, and PostgreSQL.
          </p>
          <pre className="overflow-x-auto rounded-xl bg-[#0A2540] p-5 font-mono text-xs leading-relaxed text-slate-100">
{`src/
├── app/
│   ├── (marketing)/        # Public pages (/, /docs, /api-reference, legal, support)
│   ├── (auth)/             # Private access-link sign-in portals (noindex)
│   ├── (admin)/admin/      # Protected Admin Console (overview, agents, runs, audit)
│   ├── (hr)/hr/            # Protected HR Portal (redacted financials)
│   ├── (user)/user/        # Protected Employee Portal (9 self-service pages)
│   └── api/                # REST endpoints (auth, admin, hr, payroll, agents, health)
├── db/
│   ├── schema/             # 7 pgSchema files (core, payroll, tax, employee, hr, finance, agents)
│   └── seed/               # Sequenced 12-step idempotent database seed
├── lib/
│   ├── validators/         # Strict Zod schemas (.strict(), UUIDs, email & password rules)
│   ├── admin-constants.ts  # Shared financial summary, salary bucket & rollover helpers
│   └── env.ts              # Server environment schema & guards
├── server/
│   ├── calculators/        # statutory.ts (zero-hardcode DB-rule-driven formulas)
│   ├── services/           # payroll-engine.ts, admin-dashboard.ts, employee portal/lifecycle
│   ├── auth/               # password.ts (scrypt), jwt.ts, session.ts, email-otp.ts, user-store.ts
│   ├── security/           # admin-api.ts, csrf.ts, rate-limit.ts, sanitize.ts
│   └── agents/             # registry.ts & orchestrator.ts
└── tests/                  # node:test suites run via tsx --test`}
          </pre>
        </section>

        {/* Database Schemas */}
        <section id="database" className="scroll-mt-24 space-y-6">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              Database Schemas (Single PostgreSQL DB)
            </h2>
          </div>
          <p className="text-pretty text-sm text-slate-600">
            One PostgreSQL database is split into seven Drizzle{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              pgSchema
            </code>{" "}
            namespaces so foreign keys and payroll transactions remain atomic.
            Payroll tables use{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              onDelete: restrict
            </code>
            .
          </p>

          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#F8FAFC] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Schema</th>
                    <th className="px-4 py-3">Tables</th>
                    <th className="px-4 py-3">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                  {SCHEMA_TABLE.map((row) => (
                    <tr key={row.schema}>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono font-bold text-[#0B5FFF]">
                        {row.schema}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#0A2540]">
                        {row.tables}
                      </td>
                      <td className="px-4 py-3.5 leading-relaxed">
                        {row.purpose}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[#0A2540]">
              Store vs. Compute Rule (Zero Duplication)
            </h3>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-[#F8FAFC] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Stored Once (Source Input)</th>
                      <th className="px-4 py-3">Computed / Derived</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                    {STORE_VS_COMPUTE.map((row) => (
                      <tr key={row.stored}>
                        <td className="px-4 py-3 font-mono text-[#0A2540]">
                          {row.stored}
                        </td>
                        <td className="px-4 py-3 leading-relaxed">
                          {row.computed}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Payroll & Tax Formulas */}
        <section id="formulas" className="scroll-mt-24 space-y-5">
          <div className="flex items-center gap-2.5">
            <Calculator className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              Payroll &amp; Tax Formulas (FY 2026-27)
            </h2>
          </div>
          <p className="text-pretty text-sm leading-relaxed text-slate-600">
            All formulas live in{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              src/server/calculators/statutory.ts
            </code>{" "}
            and load every rate, cap, and slab from{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              tax.statutory_parameters
            </code>{" "}
            and{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              tax.tax_slabs
            </code>
            . Money is always integer paise (₹1 = 100 paise).
          </p>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "1. Monthly Salary Split",
                lines: [
                  "Basic = round(Gross × 40%)",
                  "HRA = round(Basic × 50%)",
                  "Special Allowance = max(0, Gross − Basic − HRA)",
                ],
              },
              {
                title: "2. EPF / EPS (Monthly)",
                lines: [
                  "Wage Cap = min(Basic, ₹15,000)",
                  "Employee EPF = 12% of Wage Cap (max ₹1,800)",
                  "Employer EPS = min(₹1,250, 8.33% of Cap)",
                  "Employer EPF = 12% of Cap − EPS",
                  "Admin + EDLI = 1% of Cap",
                ],
              },
              {
                title: "3. ESI, PT & Net Pay",
                lines: [
                  "ESI only if 0 < Gross ≤ ₹21,000",
                  "Employee ESI = 0.75% | Employer = 3.25%",
                  "Professional Tax = ₹200 (when Gross > 0)",
                  "Net = max(0, Gross − EPF − ESI − PT − TDS)",
                ],
              },
            ].map((card) => (
              <div
                key={card.title}
                className="min-w-0 rounded-xl border border-slate-200 bg-[#F8FAFC] p-5"
              >
                <h3 className="text-sm font-semibold text-[#0A2540]">
                  {card.title}
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-600">
                  {card.lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="bg-[#F8FAFC] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                New Regime Slabs (FY 2026-27 / AY 2027-28)
              </div>
              <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                  {TAX_SLABS_FY2627.map((slab) => (
                    <tr key={slab.range}>
                      <td className="px-4 py-2.5 font-medium text-[#0A2540]">
                        {slab.range}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#0B5FFF]">
                        {slab.rate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-5 text-xs leading-relaxed text-slate-600">
              <h3 className="text-sm font-semibold text-[#0A2540]">
                Annual Tax &amp; Monthly TDS Steps
              </h3>
              <ol className="list-decimal space-y-1.5 pl-4">
                <li>
                  <strong className="text-[#0A2540]">Taxable Income</strong> =
                  max(0, Annual Gross − ₹75,000 Standard Deduction).
                </li>
                <li>
                  <strong className="text-[#0A2540]">Slab Tax</strong> =
                  progressive sum across the 7 slabs above.
                </li>
                <li>
                  <strong className="text-[#0A2540]">Section 87A Rebate</strong>{" "}
                  = if Taxable Income ≤ ₹12,00,000, rebate up to ₹60,000 (tax
                  becomes ₹0).
                </li>
                <li>
                  <strong className="text-[#0A2540]">Marginal Relief</strong> =
                  if just above ₹12,00,000, tax before cess cannot exceed the
                  income above ₹12,00,000.
                </li>
                <li>
                  <strong className="text-[#0A2540]">Cess</strong> = add 4%
                  Health &amp; Education Cess.
                </li>
                <li>
                  <strong className="text-[#0A2540]">Monthly TDS</strong> =
                  round(Annual Total Tax ÷ 12).
                </li>
              </ol>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              <strong>Input guardrails:</strong> Up to 500 workers per batch,
              non-negative integers up to{" "}
              <code className="font-mono">1,000,000,000</code> paise per line,
              and tax rates between <code className="font-mono">0</code> and{" "}
              <code className="font-mono">6000</code> bps (0%–60%). AI agents
              always have <code className="font-mono">taxWithheldCents = 0</code>.
            </p>
          </div>
        </section>

        {/* Double-Entry Ledger */}
        <section id="ledger" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              Tula-Balanced Double-Entry Ledger
            </h2>
          </div>
          <p className="text-pretty text-sm text-slate-600">
            Every run generated by{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              calculatePayrollRun()
            </code>{" "}
            verifies{" "}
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
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Account Name</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Amount Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                  <tr>
                    <td className="px-4 py-3 font-mono font-bold text-[#0A2540]">
                      5100
                    </td>
                    <td className="px-4 py-3 font-medium text-[#0A2540]">
                      Payroll &amp; Agent Compute Expense
                    </td>
                    <td className="px-4 py-3 font-mono text-emerald-700">
                      DEBIT
                    </td>
                    <td className="px-4 py-3 font-mono">grossTotalCents</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono font-bold text-[#0A2540]">
                      2100
                    </td>
                    <td className="px-4 py-3 font-medium text-[#0A2540]">
                      Net Payroll Payable
                    </td>
                    <td className="px-4 py-3 font-mono text-blue-700">
                      CREDIT
                    </td>
                    <td className="px-4 py-3 font-mono">netTotalCents</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono font-bold text-[#0A2540]">
                      2200
                    </td>
                    <td className="px-4 py-3 font-medium text-[#0A2540]">
                      Tax Withholding Payable
                    </td>
                    <td className="px-4 py-3 font-mono text-blue-700">
                      CREDIT
                    </td>
                    <td className="px-4 py-3 font-mono">
                      taxTotalCents (if &gt; 0)
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono font-bold text-[#0A2540]">
                      2300
                    </td>
                    <td className="px-4 py-3 font-medium text-[#0A2540]">
                      Benefits &amp; Deductions Payable
                    </td>
                    <td className="px-4 py-3 font-mono text-blue-700">
                      CREDIT
                    </td>
                    <td className="px-4 py-3 font-mono">
                      deductionsTotalCents (if &gt; 0)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Approval State Machine */}
        <section id="approvals" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <Workflow className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              Single-Decision Approval State Machine
            </h2>
          </div>
          <p className="text-pretty text-sm text-slate-600">
            Both{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              POST /api/payroll/approve
            </code>{" "}
            and{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              PATCH /api/admin/approvals/[id]
            </code>{" "}
            enforce the exact same atomic rule:
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                label: "Pending → Approved",
                detail:
                  "Allowed once. Sets reviewedAt, marks linked finalize_payroll_run payroll run as approved, logs success audit entry.",
              },
              {
                label: "Pending → Rejected",
                detail:
                  "Allowed once. Sets reviewedAt, keeps payroll run unapproved, logs flagged audit entry.",
              },
              {
                label: "Already Decided → Any",
                detail:
                  "Blocked with HTTP 409 Conflict. An approved or rejected decision can never be flipped.",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="min-w-0 rounded-xl border border-slate-200 bg-white p-4"
              >
                <p className="text-sm font-semibold text-[#0A2540]">
                  {item.label}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* API Map */}
        <section id="api-map" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              API Route Map
            </h2>
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#F8FAFC] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Endpoint Group</th>
                    <th className="px-4 py-3">Auth / Role</th>
                    <th className="px-4 py-3">Behavior &amp; Protection</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                  {API_GROUPS.map((row) => (
                    <tr key={row.route}>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[#0B5FFF]">
                        {row.route}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#0A2540]">
                        {row.auth}
                      </td>
                      <td className="px-4 py-3 leading-relaxed">{row.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Security & Secrets */}
        <section id="security" className="scroll-mt-24 space-y-5">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              Security Architecture &amp; Environment Variables
            </h2>
          </div>
          <ul className="grid gap-3 text-xs leading-relaxed text-slate-600 sm:grid-cols-2 lg:grid-cols-3">
            {SECURITY_ITEMS.map((item) => (
              <li
                key={item}
                className="flex min-w-0 items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-4"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="flex items-center gap-2 bg-[#F8FAFC] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Lock className="h-3.5 w-3.5" />
              Environment Variables (Never Commit .env.local)
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                  {ENV_VARS.map((v) => (
                    <tr key={v.name}>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-[#0A2540]">
                        {v.name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-slate-500">
                        {v.req}
                      </td>
                      <td className="px-4 py-2.5">{v.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* AI Agents */}
        <section id="ai-agents" className="scroll-mt-24 space-y-3">
          <div className="flex items-center gap-2.5">
            <Bot className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              AI Audit &amp; Orchestration Agents
            </h2>
          </div>
          <p className="text-pretty text-sm leading-relaxed text-slate-600">
            Agents are managed in{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              /admin/agents
            </code>{" "}
            and{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              /api/agents
            </code>
            . They inspect payroll runs for duplicates, unusual compensation
            changes, or missing statutory inputs and queue structured items for
            human review. Agents never move money autonomously and incur zero
            income-tax withholding.
          </p>
        </section>

        {/* Operations / Commands */}
        <section id="operations" className="scroll-mt-24 space-y-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
              Run, Verify &amp; Maintain (100-Year Checklist)
            </h2>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-[#0A2540] p-5 font-mono text-xs leading-relaxed text-slate-100">
{`pnpm install          # Install locked dependencies
pnpm dev              # Start local dev server (http://localhost:3000)

# Mandatory checks before any merge or release
pnpm typecheck        # Strict TypeScript check (tsc --noEmit)
pnpm lint             # ESLint verification
pnpm test             # Full unit & security test suite (74/74 tests)
pnpm build            # Production Next.js build

# Database lifecycle (Drizzle ORM + PostgreSQL)
pnpm db:generate      # Generate SQL migration from src/db/schema/
pnpm db:migrate       # Apply reviewed migrations (prefer SET SCHEMA, never drop data)
pnpm db:seed          # Run 12-step idempotent seed (requires dev env guards)
pnpm db:studio        # Inspect tables visually`}
          </pre>
        </section>

        {/* Footer CTA */}
        <section className="rounded-xl border border-blue-100 bg-blue-50/50 p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div className="flex min-w-0 items-start gap-3">
            <Terminal className="mt-0.5 h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[#0A2540]">
                Need endpoint schemas or portal support?
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Jump to the API Reference for request/response payloads or the
                Help Center for day-to-day questions.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 sm:mt-0 sm:shrink-0">
            <Link
              href="/api-reference"
              className="inline-flex min-h-11 items-center rounded-lg bg-[#0B5FFF] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0042C7]"
            >
              API Reference
            </Link>
            <Link
              href="/help"
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-[#0A2540] transition-colors hover:border-[#0B5FFF] hover:text-[#0B5FFF]"
            >
              Help Center
            </Link>
          </div>
        </section>
      </div>
    </InfoPageShell>
  );
}
