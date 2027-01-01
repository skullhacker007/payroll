import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { InfoPageShell } from "@/components/marketing/info-page-shell";

export const metadata: Metadata = {
  title: "Cookie Policy | VETANAM",
  description:
    "Full Cookie Policy detailing every strictly necessary authentication and OAuth security cookie used by VETANAM.",
};

const COOKIE_TYPES = [
  {
    name: "Access Token Cookie",
    purpose:
      "Authenticates active requests to protected Admin (/admin) and Employee (/user) pages and API routes.",
    attributes: "HttpOnly, SameSite=Lax, Secure (production)",
    duration: "Short-lived (rotates via refresh)",
    category: "Strictly Necessary",
  },
  {
    name: "Refresh Token Cookie",
    purpose:
      "Allows POST /api/auth/refresh to issue a fresh access token securely without requiring repeated password prompts.",
    attributes: "HttpOnly, SameSite=Lax, Secure (production)",
    duration: "Extended session lifetime",
    category: "Strictly Necessary",
  },
  {
    name: "OAuth State Cookie",
    purpose:
      "Binds the Google OAuth 2.0 callback to the initiating browser tab to defend against login CSRF attacks.",
    attributes: "HttpOnly, SameSite=Lax, Short-lived",
    duration: "Minutes (deleted on callback)",
    category: "Security",
  },
  {
    name: "OAuth PKCE Verifier Cookie",
    purpose:
      "Stores the temporary PKCE secret verified against the S256 code challenge during Google OAuth token exchange.",
    attributes: "HttpOnly, SameSite=Lax, Short-lived",
    duration: "Minutes (deleted on callback)",
    category: "Security",
  },
];

export default function CookiePolicyPage() {
  return (
    <InfoPageShell
      category="Legal"
      title="Cookie Policy"
      description="Complete breakdown of how VETANAM uses strictly necessary, security-hardened cookies to protect payroll sessions — with zero advertising or cross-site tracking cookies."
      updatedAt="January 1, 2027"
    >
      <div className="space-y-12">
        {/* Summary Callout */}
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 text-sm text-emerald-900">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
          <div>
            <p className="font-semibold">Privacy-First Cookie Posture</p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-800">
              VETANAM does not deploy third-party advertising pixels, behavioral
              profiling cookies, or cross-site tracking scripts. Every cookie we
              set is required for authentication or OAuth security.
            </p>
          </div>
        </div>

        {/* What Are Cookies */}
        <section className="max-w-3xl space-y-3">
          <h2 className="text-xl font-bold text-[#0A2540]">
            1. What Are Cookies &amp; Why We Use HttpOnly
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Cookies are small pieces of data stored by your browser to preserve
            state across HTTP requests. Storing JWT session tokens in{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              localStorage
            </code>{" "}
            exposes them to JavaScript-based attacks (XSS). By contrast, VETANAM
            marks session cookies as{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              HttpOnly
            </code>{" "}
            and{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0A2540]">
              SameSite=Lax
            </code>
            , ensuring client-side scripts cannot read them and cross-site
            requests cannot silently hijack your session.
          </p>
        </section>

        {/* Cookie Inventory Table */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#0A2540]">
            2. Cookies Used by VETANAM
          </h2>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#F8FAFC] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Cookie</th>
                    <th className="px-4 py-3">Purpose</th>
                    <th className="px-4 py-3">Attributes</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Category</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                  {COOKIE_TYPES.map((cookie) => (
                    <tr key={cookie.name} className="align-top">
                      <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[#0A2540]">
                        {cookie.name}
                      </td>
                      <td className="px-4 py-3.5 leading-relaxed">
                        {cookie.purpose}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono">
                        {cookie.attributes}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {cookie.duration}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-medium text-[#0B5FFF]">
                          {cookie.category}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Cookies We Do Not Use */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#0A2540]">
            3. What We Do Not Use
          </h2>
          <ul className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
            {[
              "No third-party advertising or retargeting cookies",
              "No cross-site behavioral analytics trackers",
              "No social-media tracking pixels",
              "No plaintext password or bank-number cookies",
            ].map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Managing Cookies */}
        <section className="max-w-3xl space-y-3">
          <h2 className="text-xl font-bold text-[#0A2540]">
            4. Managing or Disabling Cookies
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Most browsers allow you to inspect, clear, or block cookies through
            their privacy settings. You can sign out anytime from the Admin or
            User portal to clear active session cookies immediately. Please note
            that because authentication cookies are strictly necessary, blocking
            all cookies will prevent signing in to VETANAM.
          </p>
        </section>

        <div className="flex flex-wrap gap-3 pt-2 text-xs font-semibold text-[#0B5FFF]">
          <Link href="/privacy" className="hover:underline">
            Privacy Policy
          </Link>
          <span className="text-slate-300">|</span>
          <Link href="/terms" className="hover:underline">
            Terms &amp; Conditions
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
