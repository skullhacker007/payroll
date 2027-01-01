import type { Metadata } from "next";
import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "API Overview | VETANAM",
  description:
    "Public security and capability overview for VETANAM platform integrations. Full technical specifications are available only to authorized administrators.",
};

const CAPABILITIES = [
  {
    area: "Service Status",
    access: "Public",
    summary:
      "Lightweight availability check for uptime monitoring without exposing internal configuration.",
  },
  {
    area: "Identity & Sessions",
    access: "Session Required",
    summary:
      "Managed sign-in, session verification, and sign-out flows for employees and administrators.",
  },
  {
    area: "Payroll Operations",
    access: "Admin Only",
    summary:
      "Protected payroll calculation and cycle preparation restricted to authorized finance admins.",
  },
  {
    area: "Approvals & Audit",
    access: "Admin Only",
    summary:
      "Explicit review decisions and compliance checks recorded under role-based access control.",
  },
];

const ERROR_CODES = [
  {
    code: "400 Bad Request",
    meaning: "The request could not be processed due to invalid input.",
  },
  {
    code: "401 Unauthorized",
    meaning: "Authentication is required or your session has expired.",
  },
  {
    code: "403 Forbidden",
    meaning: "You do not have permission to perform this action.",
  },
  {
    code: "429 Too Many Requests",
    meaning: "Too many requests were sent in a short period. Try again later.",
  },
  {
    code: "500 Internal Server Error",
    meaning: "An unexpected error occurred. Please contact support if it persists.",
  },
];

const ACCESS_STYLES: Record<string, string> = {
  Public: "bg-emerald-50 text-emerald-700",
  "Session Required": "bg-blue-50 text-blue-700",
  "Admin Only": "bg-slate-100 text-[#0A2540]",
};

export default function ApiReferencePage() {
  return (
    <InfoPageShell
      category="Resources"
      title="API Overview"
      description="High-level summary of VETANAM integration access and security. Internal routes, schemas, and payloads are intentionally withheld from public view."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-10">
        {/* Protected Access Banner */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 space-y-1">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0A2540]">
              <Lock className="h-4 w-4 shrink-0 text-[#0B5FFF]" aria-hidden="true" />
              Restricted Technical Documentation
            </h2>
            <p className="text-pretty text-xs leading-relaxed text-slate-600">
              Detailed endpoint specifications, request schemas, and integration
              credentials are shared only with authenticated administrators and
              approved partners.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#0A2540] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0B5FFF]"
            >
              Sign In
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-[#0A2540] transition-colors hover:border-[#0B5FFF] hover:text-[#0B5FFF]"
            >
              Request Access
            </Link>
          </div>
        </div>

        {/* Security Principles */}
        <section className="grid gap-4 sm:grid-cols-3">
          {[
            {
              title: "Least-Privilege Access",
              body: "Protected operations require verified sessions and strict role checks before any data is returned.",
            },
            {
              title: "Server-Side Validation",
              body: "All submitted payloads are validated on the server; unexpected or malformed inputs are rejected.",
            },
            {
              title: "Abuse Protection",
              body: "Rate limiting, origin verification, and hardened response headers safeguard every route.",
            },
          ].map((card) => (
            <div
              key={card.title}
              className="min-w-0 rounded-xl border border-slate-200 bg-white p-5"
            >
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#0A2540]">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-[#0B5FFF]"
                  aria-hidden="true"
                />
                {card.title}
              </h3>
              <p className="mt-1.5 text-pretty text-xs leading-relaxed text-slate-600">
                {card.body}
              </p>
            </div>
          ))}
        </section>

        {/* Public Capability Summary */}
        <section className="space-y-4">
          <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
            Access Scope
          </h2>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div
              className="overflow-x-auto"
              role="region"
              aria-label="API access scope table"
              tabIndex={0}
            >
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Capability</th>
                    <th className="px-4 py-3">Access</th>
                    <th className="px-4 py-3">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {CAPABILITIES.map((item) => (
                    <tr key={item.area} className="align-top">
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-[#0A2540]">
                        {item.area}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                            ACCESS_STYLES[item.access] ??
                            "bg-slate-50 text-slate-700"
                          }`}
                        >
                          {item.access}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs leading-relaxed text-slate-600">
                        {item.summary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Standard Status Codes */}
        <section className="space-y-4">
          <h2 className="text-balance text-2xl font-bold text-[#0A2540]">
            Standard Status Codes
          </h2>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div
              className="overflow-x-auto"
              role="region"
              aria-label="HTTP status codes table"
              tabIndex={0}
            >
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#F8FAFC] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Status Code</th>
                    <th className="px-4 py-3">Meaning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                  {ERROR_CODES.map((err) => (
                    <tr key={err.code}>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono font-semibold text-[#0A2540]">
                        {err.code}
                      </td>
                      <td className="px-4 py-3.5 leading-relaxed">
                        {err.meaning}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </InfoPageShell>
  );
}
