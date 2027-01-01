# VETANAM

**VETANAM** — designed and developed by **Dot Phoenix Solutions** — is a full-stack enterprise payroll, compliance, and workforce operations platform symbolized by **Tula** (balance and precision). Built with **Next.js 16 (App Router + Turbopack)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **Drizzle ORM + PostgreSQL**, **Zod**, and **Google Gemini / Vercel AI SDK**.

## Key Features

- **Public Marketing, Docs & Legal Site (`/`, `/about`, `/docs`, `/api-reference`, `/team`, `/careers`, `/contact`, `/faq`, `/help`, `/privacy`, `/terms`, `/cookies`, `/disclaimer`)**: Enterprise landing experience with product overview, documentation, API reference, and support pages.
- **Role-Based Authentication & Hardened Security**:
  - **Employee Sign In / Sign Up (`/login`)**: Email/password (`scryptSync` + `timingSafeEqual`), Email OTP verification, and Google OAuth 2.0 with PKCE.
  - **Secret Admin Portal (`/access/[ADMIN_LOGIN_SLUG]`)**: Protected, `noindex`/`no-store` admin login gated by an environment-configured slug and high-entropy passkey (`ADMIN_ACCESS_KEY`).
  - **Session & Request Defense**: JWT access/refresh tokens (`HttpOnly`, `SameSite`, `Secure` in production), HMAC-SHA256 signed sessions, CSRF protection, rate limiting, input sanitization, strict CSP, HSTS, COOP/CORP, and `X-Frame-Options: DENY`.
- **Admin Console (`/admin`)**: Protected operations workspace with tabbed management and dedicated sub-routes:
  - **Overview**, **Dot Phoenix**, **Computers & Assets**, **Employees & Contacts**, **Payroll Analysis**, and **Clients** (`/admin?tab=...`)
  - **AI Agent Workforce** (`/admin/agents`)
  - **Payroll Runs & Double-Entry Ledger** (`/admin/runs`)
  - **Immutable Audit Trail** (`/admin/audit`)
- **Employee Self-Service Portal (`/user`)**: Dedicated employee workspace covering:
  - **Overview** (`/user`), **Payslips & Hike** (`/user/payslips`), **Tax & Form 16** (`/user/tax`)
  - **Insurance & Family** (`/user/benefits`), **Leave & Holidays** (`/user/leave`), **Team & Assets** (`/user/team`)
  - **Offers & Rewards** (`/user/perks`), **Joining & Exit** (`/user/lifecycle`), **Profile & Bank** (`/user/profile`)
- **Payroll & Compliance Engine**: Integer minor-unit calculations, double-entry ledger balancing, Indian statutory readiness (TDS New & Old Regime, EPF, ESI, PT, LWF, Form 16/24Q), and human-in-the-loop AI agent approvals.

## Folder Structure

```text
src/
├── app/
│   ├── (marketing)/              # Public landing, docs, API reference, company & legal pages
│   ├── (auth)/                   # Employee login (/login) & secret admin portal (/access/[slug])
│   ├── (admin)/admin/            # Protected Admin Console (overview, agents, runs, audit)
│   ├── (user)/user/              # Protected Employee Self-Service Portal (9 routes)
│   └── api/
│       ├── admin/                # Admin CRUD & dashboard APIs (approvals, assets, candidates, clients, employees, finance, investments, leaves, requisitions)
│       ├── agents/               # AI agent registry & execution endpoint
│       ├── auth/                 # Login, register, logout, me, refresh, OTP, Google OAuth, dev-only admin trigger
│       ├── health/               # Health check endpoint
│       └── payroll/              # Calculate & approve payroll run endpoints
├── components/
│   ├── admin/                    # Admin panels & charts
│   ├── auth/                     # Reusable auth forms
│   ├── brand/                    # VetanamLogo & Tula mark
│   ├── layout/                   # AdminShell, UserShell, navs, LogoutButton
│   ├── marketing/                # SiteHeader, SiteFooter, HeroDeviceShowcase, InfoPageShell
│   ├── ui/                       # Badge, Button, Card, TablePagination, Toast
│   └── user/                     # Employee portal helpers
├── db/                           # Drizzle ORM schema, client, migrations & seed scripts
├── lib/                          # Env, password policy, constants, utils & Zod validators
├── server/
│   ├── agents/                   # AI agent registry & orchestrator
│   ├── auth/                     # scrypt, JWT, OAuth 2.0 PKCE, email OTP, session & user store
│   ├── security/                 # Admin API guards, CSRF, rate limiting & sanitization
│   └── services/                 # Payroll engine, admin dashboard, employee portal & lifecycle
└── types/                        # Shared TypeScript domain types
tests/                            # Unit & integration tests (tsx --test)
```

## Database Schema

Defined with Drizzle ORM (`src/db/schema.ts`) for PostgreSQL:
`organizations`, `workers`, `payrollRuns`, `payslips`, `ledgerEntries`, `agentApprovals`, `auditLogs`, `jobRequisitions`, `candidates`, `clients`, `leaveRequests`, `statutoryDeadlines`, `companyInvestments`, `companyAssets`, and `financeEntries`.

## Getting Started

1. **Install dependencies**

   ```powershell
   pnpm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` and fill in your values (use strong random 32+ byte secrets for production):

   - `DATABASE_URL` — PostgreSQL connection string
   - `NEXT_PUBLIC_APP_URL` — Base URL (default `http://localhost:3000`)
   - `AUTH_SECRET`, `JWT_SECRET`, `JWT_REFRESH_SECRET` — Separate secrets for sessions & JWTs
   - `ADMIN_LOGIN_SLUG`, `ADMIN_ACCESS_KEY` — Secret admin portal path slug and passkey (min 12 chars)
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — Optional Google OAuth 2.0 (PKCE)
   - `GOOGLE_GENERATIVE_AI_API_KEY`, `GEMINI_MODEL` — Optional AI agent integration
   - Optional integrations: `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_HOST`

   > **Security note:** Never commit `.env.local`, credentials, passkeys, or OTP secrets to version control. The temporary `src/app/api/auth/dev-admin-login/route.ts` trigger is strictly limited to `NODE_ENV === "development"` and returns `404` outside development.

3. **Run database setup & start the app**

   ```powershell
   pnpm db:push
   pnpm dev
   ```

   Visit `http://localhost:3000`.

## Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start Next.js development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm typecheck` | Run strict TypeScript type checking (`tsc --noEmit`) |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run unit & integration tests (`tsx --test tests/*.test.ts`) |
| `pnpm db:generate` | Generate Drizzle migrations |
| `pnpm db:migrate` | Apply Drizzle migrations |
| `pnpm db:push` | Push schema changes directly to PostgreSQL |
| `pnpm db:studio` | Open Drizzle Studio |

## Testing

The test suite in `tests/` covers admin dashboard, API toasts, auth store, email OTP, employee lifecycle, password policy, payroll calculations, and security defenses:

```powershell
pnpm typecheck; pnpm lint; pnpm test
```
