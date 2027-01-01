import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "Disclaimer | VETANAM",
  description:
    "Full legal, statutory, tax, AI-assistance, sample-data, and external-link disclaimers for VETANAM.",
};

const SECTIONS = [
  {
    title: "1. Not Legal, Tax, or Chartered Accounting Advice",
    body: "All information, documentation, payroll calculations, statutory checklists, and compliance summaries available on VETANAM are provided solely for general informational and operational purposes. Nothing on this platform constitutes formal legal, tax, labor-law, or chartered accounting advice. Organizations should consult qualified professionals before relying on outputs for statutory filings or dispute resolution.",
  },
  {
    title: "2. Changing Statutory Regulations",
    body: "Government tax regimes, income tax slabs, TDS thresholds, EPF/ESI ceilings, Professional Tax (PT) schedules, Labour Welfare Fund (LWF) rules, and filing deadlines change periodically through official notifications and amendments. Administrators are responsible for verifying that configured basis-point rates and deduction amounts reflect the currently effective rules for their jurisdiction.",
  },
  {
    title: "3. Automated Calculations & AI Anomaly Signals",
    body: "While VETANAM uses deterministic integer minor-unit arithmetic and double-entry ledger checks to eliminate floating-point rounding drift, automated calculations depend strictly on the accuracy of input values supplied by your organization. AI anomaly or audit suggestions are advisory only and never replace explicit human review and approval.",
  },
  {
    title: "4. Demonstration & Illustrative Data",
    body: "Marketing pages, product screenshots, device mockups, API examples, and unconfigured local/sandbox environments may contain illustrative or mock names, salaries, bank accounts, and payslip breakdowns purely for demonstration. Such figures do not represent live client records or actual banking disbursements.",
  },
  {
    title: "5. External Links & Third-Party Services",
    body: "The Service may link to external websites (such as partner sites or third-party authentication providers like Google OAuth). VETANAM does not control and is not responsible for the availability, accuracy, security practices, or privacy policies of third-party websites or services.",
  },
  {
    title: "6. No Guarantee of Uninterrupted Availability",
    body: "We work continuously to keep VETANAM accurate, secure, and accessible; however, software systems and third-party hosting networks may occasionally experience downtime, latency, or unexpected defects. Maintain independent backups of critical statutory filings as required by law.",
  },
  {
    title: "7. Questions & Clarifications",
    body: "If you have questions regarding this Disclaimer or believe any information displayed on the platform requires correction, please reach out to support@vetanam.app.",
  },
];

export default function DisclaimerPage() {
  return (
    <InfoPageShell
      category="Legal"
      title="Disclaimer"
      description="Important notices defining the scope, limitations, and responsibilities associated with using VETANAM's payroll calculations, compliance guides, AI checks, and documentation."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-10">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-5 text-xs leading-relaxed text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <strong>Important:</strong> Always verify statutory deduction
            rates, tax regime elections, and bank transfer details with an
            authorized finance administrator or qualified tax advisor before
            finalizing payroll disbursements.
          </p>
        </div>

        <div className="max-w-3xl space-y-8">
          {SECTIONS.map((section) => (
            <section key={section.title} className="space-y-2.5">
              <h2 className="text-xl font-bold text-[#0A2540]">
                {section.title}
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-2 text-xs font-semibold text-[#0B5FFF]">
          <Link href="/privacy" className="hover:underline">
            Privacy Policy
          </Link>
          <span className="text-slate-300">|</span>
          <Link href="/terms" className="hover:underline">
            Terms &amp; Conditions
          </Link>
          <span className="text-slate-300">|</span>
          <Link href="/cookies" className="hover:underline">
            Cookie Policy
          </Link>
        </div>
      </div>
    </InfoPageShell>
  );
}
