<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:project-rules -->

## Mandatory Project Rules

Always read and follow [rule.md](./rule.md) on every task in this repository without waiting to be reminded:
- **Responsive**: mobile-first from 320px to desktop, `dvh`, `@container`, safe-area insets, 44px touch targets, `text-base sm:text-sm` inputs, zero horizontal overflow.
- **Perfect alignment**: consistent spacing/grid rhythm, aligned icons/controls, `min-w-0` on flex/grid text items, balanced wrapping, no clipping or overlap.
- **No extra lines & borderless logos/labels**: no borders or `ring-*` outlines on logos, brand marks, badges, or labels; keep mobile UI labels concise with no extra wrapped/orphan lines across sibling items, minimal scoped diffs, no redundant dividers/wrappers, and no dead code or unused imports.
- **Everything in sync**: single source of truth for shared components, styles, types, validators, API contracts, and tests.
- **Full protection & zero vulnerabilities**: server-side validation, strict auth/RBAC, parameterized queries, HttpOnly/CSRF/XSS protections, no leaked secrets, never compromise security, and run `pnpm typecheck`, `pnpm lint`, and relevant tests.
- **Code quality, complete tests & optimization**: deliver complete working code (no stubs), full test coverage (happy path, edge cases, security boundaries), natural human-written idiomatic style (no robotic/boilerplate AI code), high code quality as top priority, and practical optimizations noted where applied.
- **Real-world production standard (no dummy data)**: never introduce dummy data, mock bypasses, or expose OTPs, test codes, secrets, or passkeys in UI or API responses in production. *(Temporary dev-only exception: `NODE_ENV === "development"` may expose a server-backed admin demo sign-in trigger that never ships credentials/passkeys to the client and returns 404 outside development.)*
- **Concise agent replies**: keep every reply to 1–2 short lines with only essential info — no long descriptions or filler.

<!-- END:project-rules -->
