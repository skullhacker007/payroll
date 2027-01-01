import Link from "next/link";
import { VetanamLogo } from "@/components/brand/vetanam-logo";

const FOOTER_SECTIONS = [
  {
    title: "Resources",
    links: [
      { label: "Documentation", href: "/docs" },
      { label: "Help Center", href: "/help" },
      { label: "FAQs", href: "/faq" },
      { label: "API Reference", href: "/api-reference" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Contact Us", href: "/contact" },
      { label: "Our Team", href: "/team" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Cookie Policy", href: "/cookies" },
      { label: "Disclaimer", href: "/disclaimer" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="bg-[#0A2540] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <VetanamLogo tone="light" subtitle="Balanced Payroll" />
            <p className="max-w-xs text-xs leading-relaxed text-slate-400">
              Precision payroll inspired by Tula — the symbol of balance.
              Automated payouts, statutory compliance, double-entry ledger, and
              enterprise security.
            </p>
          </div>

          {FOOTER_SECTIONS.map((section) => (
            <div key={section.title}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                {section.title}
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="whitespace-nowrap transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
          <p>&copy; 2027 VETANAM. All rights reserved.</p>
          <p>
            Designed and developed by{" "}
            <a
              href="https://www.dotphoenixsolutions.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-white underline-offset-4 transition-colors hover:text-blue-300 hover:underline"
            >
              Dot Phoenix Solutions
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
