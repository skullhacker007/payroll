import type { Metadata } from "next";
import Link from "next/link";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "Terms & Conditions | VETANAM",
  description:
    "Full Terms & Conditions governing use of the VETANAM payroll platform, portals, APIs, and documentation.",
};

const SECTIONS = [
  {
    id: "acceptance",
    title: "1. Acceptance of Terms",
    paragraphs: [
      "These Terms & Conditions ('Terms') govern your access to and use of the VETANAM website, Admin Portal, Employee Portal, APIs, and related documentation (collectively, the 'Service'). By accessing or using the Service, you agree to be bound by these Terms.",
      "If you are using VETANAM on behalf of a company or other legal entity, you represent that you have authority to bind that entity to these Terms.",
    ],
  },
  {
    id: "accounts",
    title: "2. Account Registration & Role Security",
    bullets: [
      "You must provide accurate, complete information when registering or provisioning user accounts.",
      "You are responsible for safeguarding your login credentials, multi-factor settings (if enabled), and any devices with active portal sessions.",
      "Administrators are responsible for assigning roles properly so only authorized personnel gain access to /admin payroll operations.",
      "Notify security@vetanam.app immediately if you suspect unauthorized access or credential compromise.",
    ],
  },
  {
    id: "payroll-responsibility",
    title: "3. Payroll Verification & Human Approval",
    paragraphs: [
      "VETANAM supplies deterministic integer minor-unit calculations, double-entry ledger balancing, statutory configuration tools, and optional AI anomaly flags to assist your payroll workflow.",
      "Your organization remains solely responsible for validating worker master data, salary structures, tax regime elections, statutory deduction rates, and bank account details before executing final approval or initiating bank disbursements.",
    ],
  },
  {
    id: "acceptable-use",
    title: "4. Acceptable Use Policy",
    paragraphs: ["You agree not to use the Service to:"],
    bullets: [
      "Violate any applicable labor, tax, banking, privacy, or anti-money-laundering laws.",
      "Attempt to gain unauthorized access to other users' accounts, API endpoints, databases, or administrative controls.",
      "Bypass, disable, or interfere with CSRF checks, rate limits, cookie protections, or Zod input validation.",
      "Upload malicious code, scripted denial-of-service traffic, or unlawful content.",
      "Reverse engineer, scrape, or resell the Service without prior written consent.",
    ],
  },
  {
    id: "apis",
    title: "5. API Usage & Rate Limits",
    paragraphs: [
      "Use of VETANAM HTTP endpoints (including /api/payroll/calculate, /api/payroll/approve, and /api/agents) is subject to authentication, strict schema validation, and fair-use rate limits. Requests exceeding configured thresholds may receive HTTP 429 responses.",
    ],
  },
  {
    id: "ip",
    title: "6. Intellectual Property",
    paragraphs: [
      "All rights, title, and interest in VETANAM — including its software source code, Tula-inspired brand identity, visual design, layouts, and documentation — remain the exclusive property of VETANAM and its development partner, Dot Phoenix Solutions.",
      "Your organization retains ownership of all payroll, employee, and financial data submitted into the Service.",
    ],
  },
  {
    id: "availability",
    title: "7. Availability & Modifications",
    paragraphs: [
      "We strive to keep VETANAM reliable and available, but scheduled maintenance, emergency security patches, or upstream infrastructure outages may temporarily affect access. We may update, enhance, or discontinue features with reasonable notice where practicable.",
    ],
  },
  {
    id: "liability",
    title: "8. Warranties & Limitation of Liability",
    paragraphs: [
      "To the fullest extent permitted by law, the Service is provided on an 'as is' and 'as available' basis without implied warranties of merchantability, fitness for a particular purpose, or non-infringement.",
      "Neither VETANAM nor Dot Phoenix Solutions shall be liable for indirect, incidental, special, punitive, or consequential damages — including lost profits, tax penalties caused by inaccurate input data, or banking delays — arising from your use of the Service.",
    ],
  },
  {
    id: "termination",
    title: "9. Suspension & Termination",
    paragraphs: [
      "We may suspend or terminate access if these Terms are materially breached, if required by law, or to protect the security and integrity of the platform. Upon termination, your organization should export required payroll and audit records promptly.",
    ],
  },
  {
    id: "governing-law",
    title: "10. Governing Law & Changes",
    paragraphs: [
      "These Terms are governed by the applicable laws of India, without regard to conflict-of-law principles. We may revise these Terms from time to time; continued use after the updated date constitutes acceptance.",
      "Questions about these Terms may be directed to support@vetanam.app.",
    ],
  },
];

export default function TermsPage() {
  return (
    <InfoPageShell
      category="Legal"
      title="Terms & Conditions"
      description="Complete terms governing access, acceptable use, payroll responsibilities, API limits, intellectual property, and liability for the VETANAM platform."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-10">
        <nav
          aria-label="Terms contents"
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
          <Link href="/privacy" className="hover:underline">
            Privacy Policy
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
