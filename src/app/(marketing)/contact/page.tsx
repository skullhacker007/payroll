import type { Metadata } from "next";
import Link from "next/link";
import {
  Briefcase,
  Clock,
  Globe,
  Mail,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "Contact Us | VETANAM",
  description:
    "Contact VETANAM for product support, enterprise onboarding, security disclosures, partnerships, or careers.",
};

const CONTACT_CARDS = [
  {
    icon: Mail,
    title: "General & Product Support",
    value: "support@vetanam.app",
    note: "Payroll setup, portal access, API integration questions, and billing inquiries.",
  },
  {
    icon: ShieldCheck,
    title: "Security Disclosures",
    value: "security@vetanam.app",
    note: "Report suspected vulnerabilities or security concerns responsibly.",
  },
  {
    icon: Briefcase,
    title: "Careers & Partnerships",
    value: "careers@vetanam.app",
    note: "Open roles, general applications, and ecosystem partnerships.",
  },
  {
    icon: Globe,
    title: "Development Partner",
    value: "dotphoenixsolutions.com",
    href: "https://www.dotphoenixsolutions.com/",
    note: "VETANAM is designed and developed by Dot Phoenix Solutions.",
  },
];

const RESPONSE_SLAS = [
  {
    type: "Critical Security Reports",
    window: "Within 4 business hours",
    channel: "security@vetanam.app",
  },
  {
    type: "Active Payroll / Login Issues",
    window: "Same business day",
    channel: "support@vetanam.app",
  },
  {
    type: "General Inquiries & Onboarding",
    window: "Within 1 business day",
    channel: "support@vetanam.app",
  },
  {
    type: "Careers & Partnerships",
    window: "Within 3–5 business days",
    channel: "careers@vetanam.app",
  },
];

export default function ContactPage() {
  return (
    <InfoPageShell
      category="Company"
      title="Contact Us"
      description="Reach the right team directly for product support, enterprise onboarding, responsible security reporting, partnerships, or open roles."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-12">
        {/* Contact Cards */}
        <section className="grid gap-5 sm:grid-cols-2">
          {CONTACT_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B5FFF]/10 text-[#0B5FFF]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.title}
                </h2>
                {card.href ? (
                  <a
                    href={card.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block text-base font-semibold text-[#0B5FFF] hover:underline"
                  >
                    {card.value}
                  </a>
                ) : (
                  <p className="mt-1 text-base font-semibold text-[#0A2540]">
                    {card.value}
                  </p>
                )}
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {card.note}
                </p>
              </div>
            );
          })}
        </section>

        {/* Operating Hours & Location */}
        <section className="grid gap-5 sm:grid-cols-2">
          <div className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-6">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <div>
              <h3 className="text-base font-semibold text-[#0A2540]">
                Business Hours
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Monday – Friday, 9:00 AM – 6:00 PM IST (excluding national
                public holidays in India).
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-6">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#0B5FFF]" />
            <div>
              <h3 className="text-base font-semibold text-[#0A2540]">
                Headquarters &amp; Operations
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                India — Remote-first operations supporting distributed finance,
                HR, and engineering teams.
              </p>
            </div>
          </div>
        </section>

        {/* Response SLA Table */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#0A2540]">
            Expected Response Times
          </h2>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#F8FAFC] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Inquiry Type</th>
                    <th className="px-4 py-3">Target Response</th>
                    <th className="px-4 py-3">Best Channel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                  {RESPONSE_SLAS.map((row) => (
                    <tr key={row.type}>
                      <td className="px-4 py-3.5 font-semibold text-[#0A2540]">
                        {row.type}
                      </td>
                      <td className="px-4 py-3.5">{row.window}</td>
                      <td className="px-4 py-3.5 font-mono text-[#0B5FFF]">
                        {row.channel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Self-Service CTA */}
        <section className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8">
          <h2 className="text-lg font-bold text-[#0A2540]">
            Need an immediate answer?
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Browse our Documentation, Help Center, and FAQs for instant guidance
            on sign-in, payslips, taxes, and API usage.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/docs"
              className="inline-flex h-10 items-center rounded-lg bg-[#0B5FFF] px-4 text-sm font-semibold text-white hover:bg-[#0042C7]"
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
              href="/faq"
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-[#0A2540] hover:border-[#0B5FFF] hover:text-[#0B5FFF]"
            >
              FAQs
            </Link>
          </div>
        </section>
      </div>
    </InfoPageShell>
  );
}
