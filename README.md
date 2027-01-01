# AgentPayroll

A modern, full-stack **AI-Agent-First Payroll Platform** built with **Next.js 16 (App Router + Turbopack)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **Drizzle ORM + PostgreSQL**, **Zod**, and **Vercel AI SDK + Google Gemini**.

## Stack

- **Framework:** Next.js 16.5 (App Router, Turbopack, React Server Components)
- **Package Manager:** `pnpm`
- **Styling & UI:** Tailwind CSS v4, `lucide-react`, `class-variance-authority`, `clsx`, `tailwind-merge`
- **Database:** PostgreSQL + Drizzle ORM (`src/db/schema.ts`, `drizzle.config.ts`)
- **Validation:** Zod (`src/lib/validators/*`, `src/lib/env.ts`)
- **AI Agents:** Vercel AI SDK (`ai`, `@ai-sdk/google`) + `@google/genai`
- **Financial Integrity:** Integer minor-unit (cents) math + double-entry ledger balance check + human-in-the-loop approval gates

## Folder Structure

```text
src/
├── app/
│   ├── page.tsx                  # Executive Payroll & Agent Dashboard
│   ├── agents/page.tsx           # Agent Workforce & Approval Policies
│   ├── runs/page.tsx             # Payroll Runs & Double-Entry Ledger Preview
│   ├── audit/page.tsx            # Immutable Audit Trail
│   └── api/
│       ├── health/route.ts       # Readiness & provider check
│       ├── agents/route.ts       # List & validate new AI agent employees
│       └── payroll/
│           ├── calculate/route.ts # Deterministic payroll + ledger calculator
│           └── approve/route.ts   # Human approval gate endpoint
├── components/
│   ├── layout/                   # Persistent AppShell & sidebar navigation
│   └── ui/                       # Reusable Badge, Button, Card primitives
├── db/
│   ├── index.ts                  # Lazy PostgreSQL + Drizzle client
│   └── schema.ts                 # Orgs, workers, runs, payslips, ledger, approvals, audit logs
├── lib/
│   ├── env.ts                    # Zod environment validation
│   ├── utils.ts                  # cn(), currency & date formatters
│   └── validators/               # Shared API/domain Zod schemas
├── server/
│   ├── agents/
│   │   ├── registry.ts           # Core AI employee blueprints & approval gates
│   │   └── orchestrator.ts       # Gemini/AI SDK task runner (with safe fallback)
│   └── services/
│       ├── payroll-engine.ts     # Pure gross-to-net + double-entry calculator
│       └── mock-data.ts          # Preview dataset before DB is connected
└── types/
    └── domain.ts                 # Shared TypeScript interfaces
```

## Quick Start

1. Copy `.env.example` to `.env.local` and fill in your credentials (`DATABASE_URL`, `GOOGLE_GENERATIVE_AI_API_KEY`, etc.).
2. Install dependencies:
   ```powershell
   pnpm install
   ```
3. Push the schema to PostgreSQL (once `DATABASE_URL` is set):
   ```powershell
   pnpm db:push
   ```
4. Start the dev server:
   ```powershell
   pnpm dev
   ```

## Scripts

- `pnpm dev` — Start Next.js development server
- `pnpm build` — Build for production
- `pnpm start` — Start production server
- `pnpm typecheck` — Run strict TypeScript checking
- `pnpm lint` — Run ESLint
- `pnpm db:generate` / `pnpm db:migrate` / `pnpm db:push` / `pnpm db:studio` — Drizzle ORM database workflows
