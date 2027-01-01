import type { Metadata } from "next";
import Link from "next/link";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "Privacy Policy | VETANAM",
  description:
    "Comprehensive Privacy Policy describing how VETANAM collects, processes, protects, retains, and safeguards personal and payroll data.",
};

const SECTIONS = [
  {
    id: "scope",
    title: "1. Scope & Controller Information",
    paragraphs: [
      "This Privacy Policy explains how VETANAM (designed and developed by Dot Phoenix Solutions) collects, uses, stores, discloses, and safeguards information when you visit our marketing pages or access the Admin and Employee portals.",
      "For payroll records uploaded by an organization, the employing organization acts as the data controller determining why and how employee information is processed, while VETANAM acts as the service processor operating under the organization's instructions.",
    ],
  },
  {
    id: "collection",
    title: "2. Categories of Information We Collect",
    bullets: [
      "Account & Identity Data: full name, email address, hashed password credentials, role assignment (admin or user), and optional Google OAuth 2.0 subject identifier.",
      "Payroll & Compensation Data: worker IDs, worker types (human or agent), salary components (Basic, HRA, allowances, bonuses), tax rates in basis points, statutory deductions (TDS, EPF, ESI, PT, LWF), and bank payout details provided by your organization.",
      "Audit & Operational Records: payroll calculation timestamps, approval or rejection decisions, reviewer notes, and AI anomaly review summaries.",
      "Technical & Security Metadata: request rate-limit counters, CSRF origin verification signals, session rotation timestamps, and browser cookie attributes strictly necessary for authentication.",
    ],
  },
  {
    id: "use",
    title: "3. How We Use Collected Information",
    bullets: [
      "To authenticate users and administrators securely across portals.",
      "To execute deterministic integer minor-unit payroll calculations and produce balanced double-entry journal entries.",
      "To generate itemized employee payslips, tax breakdowns, and year-to-date compensation views.",
      "To surface anomaly alerts for human-in-the-loop administrator verification.",
      "To maintain immutable audit trails, prevent fraud or unauthorized access, and diagnose service health issues.",
      "To respond to support inquiries, security disclosures, and legal obligations.",
    ],
  },
  {
    id: "security",
    title: "4. Security Controls & Data Protection",
    paragraphs: [
      "VETANAM applies layered technical safeguards designed for sensitive payroll workflows:",
    ],
    bullets: [
      "Authentication sessions use HS256-signed JWT access and refresh tokens stored solely inside HttpOnly, SameSite=Lax cookies.",
      "Federated Google sign-in implements OAuth 2.0 with PKCE (S256 code challenge) and short-lived CSRF state cookies.",
      "All mutating API routes enforce CSRF origin verification, strict Zod input validation, plain-text sanitization, and per-route rate limiting.",
      "Role-based access checks isolate administrative payroll operations from employee self-service views.",
      "Bank account details displayed in the employee profile are masked to reduce shoulder-surfing and exposure risk.",
    ],
  },
  {
    id: "sharing",
    title: "5. Sharing & Sub-Processors",
    paragraphs: [
      "We do not sell, rent, or trade personal or payroll data to advertisers or data brokers. Information may be disclosed only in the following limited circumstances:",
    ],
    bullets: [
      "Authorized Administrators: HR and finance administrators within your own organization acting within their assigned permissions.",
      "Configured Infrastructure Providers: database hosting, authentication (e.g., Google OAuth when enabled), or optional AI orchestration providers configured by the workspace operator.",
      "Legal & Regulatory Compliance: when reasonably required to comply with applicable law, court order, subpoena, or lawful government request.",
      "Protection of Rights: to investigate suspected fraud, security incidents, or violations of our Terms & Conditions.",
    ],
  },
  {
    id: "retention",
    title: "6. Data Retention",
    paragraphs: [
      "Payroll data, payslips, and audit logs are retained for as long as an organization's account remains active or as necessary to satisfy statutory tax, labor, and accounting recordkeeping requirements under applicable law.",
      "Session and OAuth PKCE cookies expire automatically according to their configured security lifetimes or immediately upon logout.",
    ],
  },
  {
    id: "rights",
    title: "7. Your Privacy Rights",
    paragraphs: [
      "Depending on applicable data protection laws (including India's Digital Personal Data Protection Act, GDPR, or equivalent frameworks), you may have the right to request access to, correction of, export of, or deletion of your personal information, or to withdraw consent for optional processing.",
      "Employees should first contact their organization's payroll administrator to update employment or bank records. For platform-level privacy inquiries, email support@vetanam.app.",
    ],
  },
  {
    id: "children",
    title: "8. Children's Privacy",
    paragraphs: [
      "VETANAM is intended exclusively for business payroll and authorized workforce members. We do not knowingly collect personal information from individuals below the legal working or digital-consent age in their jurisdiction.",
    ],
  },
  {
    id: "updates",
    title: "9. Policy Updates & Contact",
    paragraphs: [
      "We may revise this Privacy Policy periodically to reflect new features, security enhancements, or regulatory requirements. Material updates will be reflected by the 'Last updated' date at the top of this page.",
      "If you have questions regarding this Privacy Policy, please contact support@vetanam.app or review our Cookie Policy and Terms & Conditions.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <InfoPageShell
      category="Legal"
      title="Privacy Policy"
      description="Detailed explanation of how VETANAM collects, processes, protects, retains, and respects personal and payroll information across our platform."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-10">
        {/* Quick Nav */}
        <nav
          aria-label="Policy sections"
          className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Contents
          </p>
          <ul className="mt-3 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="text-slate-700 hover:text-[#0B5FFF] hover:underline"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="max-w-3xl space-y-10">
          {SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-24 space-y-3"
            >
              <h2 className="text-xl font-bold text-[#0A2540]">
                {section.title}
              </h2>
              {section.paragraphs?.map((p) => (
                <p
                  key={p}
                  className="text-sm leading-relaxed text-slate-600"
                >
                  {p}
                </p>
              ))}
              {section.bullets && (
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
                  {section.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-2 text-xs font-semibold text-[#0B5FFF]">
          <Link href="/terms" className="hover:underline">
            Terms &amp; Conditions
          </Link>
          <span className="text-slate-300">|</span>
          <Link href="/cookies" className="hover:underline">
            Cookie Policy
          </Link>
          <span className="text-slate-300">|</span>
          <Link href="/disclaimer" className="hover:underline">
            Disclaimer
          </Link>
        </div>
      </div>
    </InfoPageShell>
  );
}
