import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Bot,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Mail,
  MessageSquare,
  ShieldCheck,
  Users,
} from "lucide-react";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "Help Center | VETANAM",
  description:
    "Full troubleshooting guides, onboarding checklists, payroll workflows, and employee support resources for VETANAM.",
};

const HELP_CATEGORIES = [
  {
    icon: Lock,
    title: "Account, Roles & Sign-In",
    description:
      "Get signed into the right portal, manage sessions safely, and resolve authentication errors.",
    articles: [
      {
        title: "Signing into the Employee Portal",
        detail:
          "Use /login to view your own payslips, tax breakdowns, and bank profile. Organization administrators receive a private, passkey-protected sign-in link from Security.",
      },
      {
        title: "Why sessions automatically refresh",
        detail:
          "VETANAM rotates short-lived access tokens using HttpOnly refresh cookies via POST /api/auth/refresh so your session remains protected without frequent re-logins.",
      },
      {
        title: "Troubleshooting Google OAuth sign-in",
        detail:
          "Ensure cookies are enabled in your browser and complete the sign-in flow in the same tab so the short-lived PKCE state cookie validates correctly.",
      },
    ],
  },
  {
    icon: Banknote,
    title: "Running & Approving Payroll",
    description:
      "Prepare draft cycles, handle variable pay or deductions, and reconcile balanced ledger totals.",
    articles: [
      {
        title: "Preparing a clean payroll batch",
        detail:
          "Confirm every worker has a unique workerId, an ISO 4217 currency code (e.g., INR or USD), gross pay entered in minor units, and accurate basis-point tax rates.",
      },
      {
        title: "Handling bonuses, arrears & LOP deductions",
        detail:
          "Include one-time bonuses in grossCents for the applicable period and capture loss-of-pay or EMI recoveries inside deductionsCents.",
      },
      {
        title: "Approving or rejecting pending runs",
        detail:
          "Open the Admin Runs page, review flagged anomalies, add a clear reviewer note explaining your decision, and confirm approval before marking payouts settled.",
      },
    ],
  },
  {
    icon: FileText,
    title: "Employee Payslips & Taxes",
    description:
      "Understand earnings, statutory withholdings, YTD totals, and direct-deposit verification.",
    articles: [
      {
        title: "Reading your gross-to-net salary breakdown",
        detail:
          "Gross pay lists Basic, HRA, and allowances; deductions list TDS, EPF, ESI, and Professional Tax; Net Pay is the exact amount disbursed to your bank account.",
      },
      {
        title: "New vs. Old Tax Regime TDS",
        detail:
          "TDS withholding depends on the tax regime selected with your HR/payroll administrator and any verified investment declarations submitted for the financial year.",
      },
      {
        title: "Updating bank account details",
        detail:
          "For disbursement security, bank details shown in /user/profile are masked. Contact your payroll administrator to verify and update your NEFT/IMPS account.",
      },
    ],
  },
  {
    icon: ShieldCheck,
    title: "Compliance, Audit & Security",
    description:
      "Verify statutory calculations, review immutable approval logs, and respond to security notices.",
    articles: [
      {
        title: "Checking the Admin Audit Trail",
        detail:
          "Visit /admin/audit to inspect timestamped records of payroll calculations, AI anomaly flags, approvals, and rejections with reviewer notes.",
      },
      {
        title: "Understanding rate limits (HTTP 429)",
        detail:
          "If repeated login or API requests trigger a 429 response, wait for the cooldown window before retrying. Persistent spikes may indicate an automated script.",
      },
      {
        title: "Checking live platform health",
        detail:
          "Visit GET /api/health anytime to verify service availability and whether database and AI providers are configured in your environment.",
      },
    ],
  },
];

const TROUBLESHOOTING = [
  {
    issue: "Cannot access /admin pages",
    cause: "Signed in with a standard employee/user role.",
    fix: "Contact your organization administrator or use your assigned private sign-in link.",
  },
  {
    issue: "Validation error on /api/payroll/calculate",
    cause: "Decimal values passed instead of integer minor units, or taxRateBps outside 0–6000.",
    fix: "Convert all monetary fields to integers (multiply by 100) and express tax rates in basis points (e.g., 10% = 1000).",
  },
  {
    issue: "CSRF / Origin check rejected (403)",
    cause: "State-changing API call originated from a mismatched host or missing Origin header.",
    fix: "Submit requests from the same deployed origin as the VETANAM web application.",
  },
  {
    issue: "Session expired unexpectedly",
    cause: "Browser cleared HttpOnly cookies or refresh token expired.",
    fix: "Sign in again through /login to issue a fresh access and refresh cookie pair.",
  },
];

const ONBOARDING_CHECKLIST = [
  "Confirm environment variables (JWT secret, database URL, optional Google OAuth & AI keys).",
  "Verify GET /api/health returns status: ok.",
  "Provision an administrator account and verify access via the private passkey-protected link.",
  "Run a test draft payroll batch with 2–3 sample lines to confirm double-entry balance.",
  "Verify an employee account can sign in at /login and view payslips.",
  "Review /admin/audit to confirm approval notes are recorded accurately.",
];

export default function HelpCenterPage() {
  return (
    <InfoPageShell
      category="Resources"
      title="Help Center"
      description="Detailed guides, step-by-step troubleshooting, and onboarding checklists for both payroll administrators and employees using VETANAM."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-14">
        {/* Category Guides */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-[#0A2540]">Browse by Topic</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {HELP_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.title}
                  className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B5FFF]/10 text-[#0B5FFF]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-semibold text-[#0A2540]">
                      {cat.title}
                    </h3>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {cat.description}
                  </p>
                  <div className="mt-5 space-y-4 pt-1">
                    {cat.articles.map((article) => (
                      <div key={article.title}>
                        <h4 className="flex items-start gap-2 text-sm font-semibold text-[#0A2540]">
                          <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5FFF]" />
                          <span>{article.title}</span>
                        </h4>
                        <p className="mt-1 pl-5 text-xs leading-relaxed text-slate-600">
                          {article.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Common Troubleshooting Table */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-[#0A2540]">
            Quick Troubleshooting Matrix
          </h2>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#F8FAFC] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Symptom</th>
                    <th className="px-4 py-3">Likely Cause</th>
                    <th className="px-4 py-3">Recommended Fix</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                  {TROUBLESHOOTING.map((row) => (
                    <tr key={row.issue} className="align-top">
                      <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[#0A2540]">
                        {row.issue}
                      </td>
                      <td className="px-4 py-3.5 leading-relaxed">
                        {row.cause}
                      </td>
                      <td className="px-4 py-3.5 leading-relaxed">
                        {row.fix}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Admin Onboarding Checklist */}
        <section className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Bot className="h-5 w-5 text-[#0B5FFF]" />
            <h2 className="text-xl font-bold text-[#0A2540]">
              New Workspace Launch Checklist
            </h2>
          </div>
          <ul className="mt-5 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
            {ONBOARDING_CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Support Channels */}
        <section className="grid gap-5 rounded-xl border border-slate-200 bg-white p-6 sm:grid-cols-3 sm:p-8">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <div>
              <h3 className="text-sm font-semibold text-[#0A2540]">
                Email Support
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                support@vetanam.app for billing, compliance, and technical help.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <div>
              <h3 className="text-sm font-semibold text-[#0A2540]">
                Support Hours
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Monday – Friday, 9:00 AM – 6:00 PM IST (response within 1
                business day).
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MessageSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <div>
              <h3 className="text-sm font-semibold text-[#0A2540]">
                Self-Service Links
              </h3>
              <div className="mt-1 flex flex-wrap gap-3 text-xs font-semibold text-[#0B5FFF]">
                <Link href="/docs" className="hover:underline">
                  Documentation
                </Link>
                <Link href="/faq" className="hover:underline">
                  FAQs
                </Link>
                <Link href="/contact" className="hover:underline">
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50/50 p-5">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-[#0B5FFF]" />
            <p className="text-sm font-medium text-[#0A2540]">
              Looking for direct enterprise onboarding?
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex h-9 items-center rounded-lg bg-[#0B5FFF] px-4 text-xs font-semibold text-white hover:bg-[#0042C7]"
          >
            Contact Our Team
          </Link>
        </div>
      </div>
    </InfoPageShell>
  );
}
