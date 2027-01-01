# Project Rules (Always Follow)

These rules apply to every task, edit, component, and API route in this repository without needing to be repeated.

## 1. Responsive Across All Viewports
- Design mobile-first and verify layouts from **320px** up through tablet and desktop.
- Use dynamic viewport units (`dvh`/`dvw`) instead of `vh`/`vw` for full-height shells.
- Use container queries (`@container`) for component-level responsiveness where appropriate.
- Respect safe-area insets (`env(safe-area-inset-*)`) on edge-anchored headers, footers, and bars.
- Maintain minimum **44×44px** touch targets on interactive controls (`min-h-11` / `min-w-11` on mobile).
- Prevent iOS input auto-zoom by using `text-base sm:text-sm` on form inputs.
- Never allow unintended horizontal page overflow or clipped controls.

## 2. Perfect Alignment
- Keep consistent spacing, padding, border radii, and grid/flex rhythm across every section.
- Ensure headers, badges, icons, inputs, labels, and action buttons align cleanly across breakpoints.
- Use `min-w-0` on flex/grid children that hold text or emails so layouts never break or squeeze siblings.
- Use `text-balance` on short headings and `text-pretty` on body copy to avoid awkward wraps.
- Verify no overlapping text, cramped rows, or misaligned borders on small screens.

## 3. No Extra Lines & Borderless Logos/Labels
- **No border for logos and labels**: keep `VetanamLogo`, `TulaMark`, brand marks, badges, tags, and status/category labels borderless (no `border` or `ring-*` outlines); use clean background tint, spacing, and typography instead.
- Keep UI text concise on mobile — **no extra wrapped lines or orphan words** in stat labels, buttons, badges, headers, or sibling grid items; every sibling item should share the same clean line count.
- Keep changes minimal, focused, and strictly scoped to the task.
- Avoid unnecessary wrapper divs, redundant borders/dividers, duplicate CSS rules, or leftover comments.
- Remove unused imports, variables, and dead code touched by your changes.
- Write clean, direct code without speculative abstractions or boilerplate.

## 4. Everything in Sync
- Reuse shared components, design tokens (`src/app/globals.css`), validators, and types as single sources of truth.
- When changing a schema, API contract, route, role, or shared component, update every dependent caller, page, and test together.
- Keep Admin and Employee portals visually consistent with their shared brand system (`VetanamLogo`, `#0A2540` navy, `#0B5FFF` brand blue).
- Ensure UI state, loading/error states, server validation, and database writes always match.

## 5. Full Protection & Zero Vulnerabilities
- Validate and sanitize all untrusted inputs on the server (e.g., `zod`) and avoid trusting client-supplied role/auth state.
- Enforce authentication, authorization (RBAC), and ownership checks on every protected API route and server action.
- Use parameterized Drizzle queries only — never interpolate raw user input into SQL, HTML, or shell commands.
- Protect cookies and tokens with `HttpOnly`, `SameSite`, and `Secure` (in production), plus CSRF/state checks for OAuth flows.
- Never expose secrets, credentials, stack traces, or internal errors in client responses or logs.
- Prevent XSS (`dangerouslySetInnerHTML` avoided), open redirects, and mass-assignment bugs.
- Always use proper semantic form attributes (`autocomplete`, `type`, `required`, `aria-*`) and accessible contrast/focus states.
- Never compromise security for convenience, speed, or brevity.
- Run `pnpm typecheck`, `pnpm lint`, and relevant `pnpm test` checks before finishing.

## 6. Code Quality, Complete Tests & Optimization
- **Whole, complete code**: always deliver full, working implementations with no placeholders, `TODO` stubs, or skipped edge cases.
- **Complete test cases**: add or update focused unit/integration tests covering happy paths, edge cases, invalid inputs, and security boundaries for every change.
- **Professional human style**: write clean, idiomatic, direct code with concise, purposeful comments only where the *why* isn't obvious — avoid verbose, robotic, or boilerplate AI-style code and comments.
- **High code quality first**: prioritize readability, strict TypeScript types, small cohesive functions, consistent naming, and clear error handling.
- **Optimize where needed**: apply practical performance optimizations (avoid redundant renders, allocations, N+1 queries, and unnecessary dynamic work; leverage server components, streaming `<Suspense>`, and caching appropriately) and briefly note key optimizations when applied.
- **Real-world production standard (no dummy data)**: build for real-world deployment — never introduce dummy data, mock bypasses, or leak OTPs, test codes, secrets, or passkeys in UI text or API responses in production. *(Temporary dev-only exception: `NODE_ENV === "development"` may expose a server-backed admin demo sign-in trigger that never ships credentials/passkeys to the client and returns 404 outside development.)*

## 7. Concise Agent Replies
- Keep every reply to **1–2 short lines** with only the essential result, blocker, or next step — no long descriptions, recaps, or filler.
