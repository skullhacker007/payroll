import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Bot,
  Calculator,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileSpreadsheet,
  FileText,
  Globe2,
  KeyRound,
  Landmark,
  Lock,
  Receipt,
  Scale,
  ShieldCheck,
  Smartphone,
  Users,
  Zap,
} from "lucide-react";
import { TulaMark } from "@/components/brand/vetanam-logo";
import { HeroDeviceShowcase } from "@/components/marketing/hero-device-showcase";
import { formatCurrency } from "@/lib/utils";
import {
  EMPLOYEE_BANK_INFO,
  LATEST_PAID_EMPLOYEE_PAYSLIP,
} from "@/server/services/mock-data";

const FEATURES = [
  {
    icon: Zap,
    title: "Automated Salary Processing",
    description:
      "Process monthly, semi-monthly, or bi-weekly payroll in minutes using exact integer minor-unit math with zero rounding drift.",
  },
  {
    icon: Calculator,
    title: "Flexible Salary Structures",
    description:
      "Configure Basic, HRA, allowances, variable bonuses, overtime, incentives, and off-cycle payouts for full-time staff and contractors.",
  },
  {
    icon: ShieldCheck,
    title: "Statutory & Tax Compliance",
    description:
      "Automate income tax (TDS under New & Old Regime), EPF, ESI, Professional Tax, LWF, and Form 16 with compliance alerts.",
  },
  {
    icon: FileSpreadsheet,
    title: "Tula-Balanced Double-Entry Ledger",
    description:
      "Every payroll cycle produces balanced debit and credit journal entries so payroll expense always equals net payouts plus liabilities.",
  },
  {
    icon: Banknote,
    title: "Direct Bank Payouts",
    description:
      "Track disbursements end to end — from draft calculation and admin sign-off to bank transfer settlement and reconciliation.",
  },
  {
    icon: Receipt,
    title: "Claims, Loans & Deductions",
    description:
      "Manage expense reimbursements, travel claims, loss-of-pay (LOP) adjustments, salary advances, and EMI recoveries accurately.",
  },
  {
    icon: FileText,
    title: "Instant Employee Payslips",
    description:
      "Generate clear, itemized payslips with gross-to-net breakdowns, YTD earnings, and tax summaries accessible 24/7 in the User Portal.",
  },
  {
    icon: Bot,
    title: "AI Anomaly & Audit Watch",
    description:
      "Dedicated AI agents scan for duplicate payouts, sudden salary spikes, and tax-rate changes before requesting human approval.",
  },
  {
    icon: KeyRound,
    title: "JWT & OAuth 2.0 Security",
    description:
      "Protected with HS256 HttpOnly JWT access/refresh rotation, Google OAuth 2.0 + PKCE, CSRF defense, rate limiting, and strict validation.",
  },
];

const COMPLIANCE_ITEMS = [
  {
    title: "TDS & Income Tax (Form 16 / 24Q)",
    detail: "New & Old Tax Regime support, investment declarations, and annual Form 16 generation.",
  },
  {
    title: "EPF / Provident Fund (ECR Ready)",
    detail: "Accurate 12% employee & employer contribution splits with UAN-ready ECR outputs.",
  },
  {
    title: "ESI & Labour Welfare Fund (LWF)",
    detail: "Threshold-based ESI deductions and state-wise LWF schedules across India.",
  },
  {
    title: "State-Wise Professional Tax (PT)",
    detail: "Multi-state PT slabs for Maharashtra, Karnataka, Telangana, Tamil Nadu & more.",
  },
  {
    title: "Gratuity, Bonus & F&F Settlement",
    detail: "Full-and-final exit settlements, leave encashment, and statutory bonus tracking.",
  },
  {
    title: "NEFT / RTGS / IMPS Bank Payouts",
    detail: "Direct bank salary disbursements only after explicit admin sign-off & audit log.",
  },
];

const SALARY_EARNINGS = [
  { label: "Basic Salary (40%)", amount: formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.basicCents) },
  {
    label: "House Rent Allowance (HRA)",
    amount: formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.hraCents),
  },
  {
    label: "Special Allowance",
    amount: formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.specialAllowanceCents),
  },
  {
    label: "Performance Bonus",
    amount: formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.bonusCents),
  },
];

const SALARY_DEDUCTIONS = [
  {
    label: "EPF (12% of Basic)",
    amount: formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.epfCents),
  },
  {
    label: "Professional Tax (State PT)",
    amount: formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.professionalTaxCents),
  },
  {
    label: "Income Tax Deducted (TDS)",
    amount: formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.tdsCents),
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    icon: Users,
    title: "Configure Workforce & Rules",
    description:
      "Add employees, departments, salary structures, tax declarations, and verified bank details.",
  },
  {
    step: "02",
    icon: CalendarClock,
    title: "Sync Attendance & Claims",
    description:
      "Capture working days, leave/LOP adjustments, overtime, bonuses, and expense claims.",
  },
  {
    step: "03",
    icon: Calculator,
    title: "Calculate & Balance (Tula)",
    description:
      "Compute exact gross-to-net figures, verify statutory taxes, and balance DR = CR (₹0.00).",
  },
  {
    step: "04",
    icon: Landmark,
    title: "Approve & Issue Payslips",
    description:
      "Admins approve the run, payouts settle via NEFT / IMPS, and payslips publish instantly.",
  },
];

const STATS = [
  {
    icon: Globe2,
    value: "36",
    label: "India Jurisdictions",
    detail: "28 States & 8 UTs",
  },
  {
    icon: Scale,
    value: "₹0.00",
    label: "Ledger Variance",
    detail: "Double-entry precision",
  },
  {
    icon: Clock3,
    value: "< 4 min",
    label: "Payroll Cycle",
    detail: "Draft to bank payout",
  },
  {
    icon: Smartphone,
    value: "24/7",
    label: "Employee Portal",
    detail: "Payslips & Form 16",
  },
] as const;

const CORE_PILLARS = [
  {
    icon: Lock,
    badge: "SECURE",
    title: "Bank-Grade Security",
    description:
      "HS256 HttpOnly JWT, OAuth 2.0 + PKCE, scrypt password hashing, strict Zod validation, CSRF & XSS protection.",
    tone: "bg-emerald-50 text-emerald-700",
    iconTone: "bg-emerald-600 text-white",
  },
  {
    icon: Zap,
    badge: "FAST",
    title: "Minutes, Not Days",
    description:
      "Automated gross-to-net INR calculations, instant double-entry journals, and direct NEFT/RTGS/IMPS payouts.",
    tone: "bg-amber-50 text-amber-800",
    iconTone: "bg-amber-500 text-white",
  },
  {
    icon: Calculator,
    badge: "ACCURATE",
    title: "Zero Rounding Drift",
    description:
      "Integer minor-unit (paise) math ensures Debits always equal Credits (DIFF ₹0.00) across every payslip.",
    tone: "bg-blue-50 text-[#0B5FFF]",
    iconTone: "bg-[#0B5FFF] text-white",
  },
  {
    icon: ShieldCheck,
    badge: "COMPLIANT",
    title: "India Statutory Ready",
    description:
      "Automated EPF, ESI, Professional Tax, LWF & TDS compliance with immutable logs and admin sign-off.",
    tone: "bg-indigo-50 text-indigo-700",
    iconTone: "bg-indigo-600 text-white",
  },
];

const SECURITY_PILLARS = [
  "RFC 7519 HS256 JWT (15m access + rotating refresh)",
  "OAuth 2.0 Authorization Code + PKCE (S256)",
  "Strict Zod .strict() validation & XSS/SQLi protection",
  "CSP, HSTS, X-Frame-Options: DENY & CSRF checks",
];

const FAQS = [
  {
    q: "Does VETANAM support India statutory compliance (EPF, ESI, PT, TDS)?",
    a: "Yes. VETANAM is built for India payroll across 28 States & 8 Union Territories, covering EPF, ESI, state-wise Professional Tax (PT), LWF, TDS under New & Old Income Tax Regimes, and Form 16 / 24Q workflows.",
  },
  {
    q: "What does the Tula symbol represent in VETANAM?",
    a: "Tula is the traditional symbol of a balance scale. It represents VETANAM's core guarantee: fair employee compensation and double-entry ledger accuracy where total debits always equal total credits (DIFF ₹0.00).",
  },
  {
    q: "How are salary payouts disbursed to Indian bank accounts?",
    a: "Once finance admins approve a payroll cycle, net payouts are queued for NEFT, RTGS, or IMPS direct bank transfers with complete status tracking and reconciliation.",
  },
  {
    q: "Can AI agents release salary payouts without approval?",
    a: "No. AI agents prepare calculations, verify EPF/PT/TDS deductions, and flag anomalies. Every payroll run requires explicit Admin Console sign-off before funds are disbursed.",
  },
  {
    q: "What can employees do in the User Self-Service (ESS) Portal?",
    a: "Employees can view their next pay date, inspect monthly payslips with Basic/HRA/Special Allowance/Bonus and EPF/PT/TDS breakdowns, and verify their direct-deposit bank profile.",
  },
  {
    q: "How is sensitive payroll data secured?",
    a: "All authentication runs on a Node.js backend using scrypt password hashing, HS256 JWT cookies with refresh rotation, Google OAuth 2.0 + PKCE, CSRF origin validation, rate limiting, and parameterized database queries.",
  },
];

export default function LandingPage() {
  return (
    <div className="overflow-x-clip bg-white">
      {/* Dark Navy Hero — Laptop (System) + Mobile Showcase (ADP India Style) */}
      <section className="relative overflow-hidden bg-[#050A30] text-white">
        {/* Cinematic radial blue glow behind the devices */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_72%_48%,rgba(11,95,255,0.24),transparent_60%)]"
        />
        <TulaMark className="pointer-events-none absolute -left-16 bottom-4 h-72 w-72 text-white/[0.03] sm:h-96 sm:w-96" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:py-16">
          <div className="min-w-0 space-y-6 lg:col-span-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-200">
              <TulaMark className="h-4 w-4 text-blue-400" />
              <span>VETANAM · Web System &amp; Mobile App</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:whitespace-nowrap lg:text-[26px] xl:text-[31px] lg:leading-[1.15]">
              Payroll for{" "}
              <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                Indian Businesses
              </span>
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-slate-300 text-balance sm:text-base">
              One platform solution on <strong>Desktop &amp; Mobile</strong>.
              Accurate INR payroll, <strong>PF, ESI, TDS, PT</strong> compliance,
              and instant employee payslips anywhere.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                <Lock className="h-3 w-3" />
                Secure
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                <Zap className="h-3 w-3" />
                Fast
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-2.5 py-1 text-[11px] font-semibold text-blue-200">
                <Calculator className="h-3 w-3" />
                Accurate
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-2.5 py-1 text-[11px] font-semibold text-indigo-200">
                <ShieldCheck className="h-3 w-3" />
                Compliant
              </span>
            </div>
          </div>

          {/* Right: Laptop + Smartphone Side-by-Side Showcase */}
          <div className="min-w-0 lg:col-span-7">
            <HeroDeviceShowcase />
          </div>
        </div>
      </section>

      {/* Platform Proof Strip */}
      <section
        aria-label="Key platform metrics"
        className="border-b border-slate-200/80 bg-[#F8FAFC]"
      >
        <dl className="mx-auto grid max-w-7xl grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-slate-200/80">
          {STATS.map(({ icon: Icon, value, label, detail }) => (
            <div
              key={label}
              className="group min-w-0 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
            >
              <dt className="flex items-center gap-2 text-xs font-semibold text-slate-600 sm:text-[13px]">
                <Icon
                  className="h-4 w-4 shrink-0 text-[#0B5FFF]"
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </dt>
              <dd className="mt-2.5 text-[clamp(1.75rem,1.35rem+1.1vw,2.25rem)] font-bold leading-none tabular-nums tracking-[-0.03em] text-[#0A2540]">
                {value}
              </dd>
              <p className="mt-1.5 whitespace-nowrap text-xs text-slate-500">
                {detail}
              </p>
            </div>
          ))}
        </dl>
      </section>

      {/* Core Pillars: Secure, Fast, Accurate, Compliant */}
      <section className="border-b border-slate-100 bg-white py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_PILLARS.map(({ icon: Icon, badge, title, description, tone, iconTone }) => (
              <div
                key={badge}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-sm ${iconTone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${tone}`}
                  >
                    {badge}
                  </span>
                </div>
                <h2 className="mt-4 text-base font-bold text-[#0A2540]">
                  {title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Complete Payroll Suite Grid */}
      <section
        id="products"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
      >
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0B5FFF]">
            One Platform Solution
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0A2540] sm:text-3xl lg:whitespace-nowrap lg:text-4xl">
            Every payroll function, unified in one place
          </h2>
          <p className="mt-3 text-sm text-slate-600 text-balance sm:text-base">
            From salary structures and statutory filings to direct payouts and
            payslips — zero spreadsheets.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:mt-14 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }, index) => (
            <div
              key={title}
              className={`group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5 ${
                index === FEATURES.length - 1 ? "sm:col-span-2 lg:col-span-1" : ""
              }`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#0B5FFF] transition-colors group-hover:bg-[#0B5FFF] group-hover:text-white">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-base font-bold text-[#0A2540]">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Sample Salary Breakdown & Compliance Coverage */}
      <section
        id="compliance"
        className="border-y border-slate-200 bg-[#F8FAFC] py-16 sm:py-20"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#0B5FFF]">
                Statutory Compliance &amp; Controls
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0A2540] sm:text-3xl lg:whitespace-nowrap">
                Tax accuracy &amp; audit readiness
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Stay compliant every pay cycle with automated statutory
                deductions, location-aware tax rules, and mandatory human
                approvals before payouts release.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {COMPLIANCE_ITEMS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div>
                      <p className="text-xs font-bold text-[#0A2540]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sample Itemized Payslip Preview */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/60">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0A2540] px-6 py-4 text-white">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
                    Sample India Employee Payslip
                  </p>
                  <p className="text-sm font-bold">
                    {LATEST_PAID_EMPLOYEE_PAYSLIP.period} · Monthly
                  </p>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  Paid
                </span>
              </div>

              <div className="grid gap-6 p-6 sm:grid-cols-2">
                <div className="flex flex-col">
                  <p className="border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Earnings
                  </p>
                  <ul className="mt-3 mb-4 space-y-2.5 text-xs">
                    {SALARY_EARNINGS.map((row) => (
                      <li
                        key={row.label}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="text-slate-600">{row.label}</span>
                        <span className="shrink-0 font-mono font-semibold text-[#0A2540]">
                          {row.amount}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex items-center justify-between border-t border-slate-200 pt-2.5 text-xs font-bold text-[#0A2540]">
                    <span>Gross Earnings</span>
                    <span className="font-mono">
                      {formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.grossCents)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col">
                  <p className="border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Deductions &amp; Taxes
                  </p>
                  <ul className="mt-3 mb-4 space-y-2.5 text-xs">
                    {SALARY_DEDUCTIONS.map((row) => (
                      <li
                        key={row.label}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="text-slate-600">{row.label}</span>
                        <span className="shrink-0 font-mono font-semibold text-rose-700">
                          -{row.amount}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex items-center justify-between border-t border-slate-200 pt-2.5 text-xs font-bold text-[#0A2540]">
                    <span>Total Deductions</span>
                    <span className="font-mono text-rose-700">
                      -{formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.totalDeductionsCents)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-blue-50/70 px-6 py-4">
                <div>
                  <p className="text-xs font-medium text-slate-600">
                    Net Take-Home Pay (Direct Deposit)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {EMPLOYEE_BANK_INFO.bankName} ·{" "}
                    {EMPLOYEE_BANK_INFO.fullMask} · Verified
                  </p>
                </div>
                <p className="font-mono text-2xl font-extrabold tabular-nums text-[#0B5FFF]">
                  {formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.netCents)}
                </p>
              </div>

              <div className="grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-center text-[11px]">
                <div className="px-2">
                  <p className="text-slate-500">Employer EPF</p>
                  <p className="mt-0.5 font-mono font-bold tabular-nums text-[#0A2540]">
                    {formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.epfCents)}
                  </p>
                </div>
                <div className="px-2">
                  <p className="text-slate-500">Tax Regime</p>
                  <p className="mt-0.5 font-semibold text-[#0A2540]">
                    New (FY 26-27)
                  </p>
                </div>
                <div className="px-2">
                  <p className="text-slate-500">Ledger Check</p>
                  <p className="mt-0.5 font-semibold text-emerald-700">
                    Balanced · ₹0
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Payroll Lifecycle */}
      <section
        id="workflow"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0B5FFF]">
            Payroll Lifecycle
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0A2540] sm:text-3xl lg:whitespace-nowrap">
            Four clear steps every pay cycle
          </h2>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map(({ step, icon: Icon, title, description }) => (
            <div
              key={step}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#0B5FFF]">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-mono text-xl font-extrabold text-[#0B5FFF]/25">
                  {step}
                </span>
              </div>
              <h3 className="mt-4 text-sm font-bold text-[#0A2540]">{title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Security Banner */}
      <section
        id="security"
        className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
      >
        <div className="overflow-hidden rounded-3xl bg-[#0A2540] p-6 text-white shadow-xl sm:p-10 lg:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <Lock className="h-3.5 w-3.5" />
                Zero-Trust Security Architecture
              </span>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl lg:whitespace-nowrap">
                Security for sensitive payroll data
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-slate-300">
                Every route and API endpoint enforces JWT role authentication,
                strict Zod input validation, CSRF origin checks, rate limiting,
                and hardened HTTP headers.
              </p>
            </div>

            <div className="space-y-2.5 lg:col-span-5">
              {SECURITY_PILLARS.map((pillar) => (
                <div
                  key={pillar}
                  className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3 text-xs font-medium text-slate-100 ring-1 ring-inset ring-white/10 sm:text-sm"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{pillar}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Role-Based Portals */}
      <section
        id="portals"
        className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0B5FFF]">
            Role-Based Access
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0A2540] sm:text-3xl lg:whitespace-nowrap">
            Choose your VETANAM workspace
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl bg-[#0A2540] p-7 text-white shadow-lg sm:p-8">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                For Finance &amp; HR Admins
              </div>
              <h3 className="mt-4 text-2xl font-bold">Admin Console</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Manage workforce rosters, payroll cycles, tax overrides,
                approval queues, double-entry ledgers, and immutable audit logs.
              </p>
              <ul className="mt-5 space-y-2 text-xs text-slate-200 sm:text-sm">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  Approve or reject pending payroll runs
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  Monitor AI payroll &amp; compliance agents
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  Inspect balanced DR = CR journal entries
                </li>
              </ul>
            </div>
            <Link
              href="/contact"
              className="mt-8 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0B5FFF] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0042C7] sm:w-fit"
            >
              Request Access
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0B5FFF]">
                <Users className="h-3.5 w-3.5" />
                For Employees &amp; Contractors
              </div>
              <h3 className="mt-4 text-2xl font-bold text-[#0A2540]">
                User Self-Service Portal
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Personal workspace where employees track upcoming pay dates,
                inspect tax withholdings, download payslips, and verify bank
                details.
              </p>
              <ul className="mt-5 space-y-2 text-xs text-slate-700 sm:text-sm">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  Instant access to monthly &amp; semi-monthly payslips
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  Clear gross-to-net tax breakdown
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  Verified direct-deposit profile overview
                </li>
              </ul>
            </div>
            <Link
              href="/login"
              className="mt-8 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-[#0A2540] transition-colors hover:border-[#0B5FFF] hover:text-[#0B5FFF] sm:w-fit"
            >
              Employee Login
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Payroll FAQ Accordion */}
      <section
        id="faq"
        className="border-t border-slate-200 bg-[#F8FAFC] py-16 sm:py-20"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-[#0B5FFF]">
              Frequently Asked Questions
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0A2540] sm:text-3xl lg:whitespace-nowrap">
              Payroll &amp; platform answers
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-slate-200 bg-white px-5 py-4 open:border-blue-200 open:shadow-sm"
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
        </div>
      </section>
    </div>
  );
}
