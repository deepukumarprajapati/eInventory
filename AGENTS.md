# eInventory — agent notes

**Product & architecture briefing:** [`docs/AI_CONTEXT.md`](docs/AI_CONTEXT.md)

**Cursor rules:** `.cursor/rules/einventory-*.mdc` (always-on product + architecture; Prisma rules on schema/actions).

**Demo login:** `ganesh@ganeshstore.in` / `ganesh123` (run `npm run db:seed`).

**Quick commands:** `npm run db:setup` · `npm run dev` · `npm run db:push` · `npm run db:seed` · `npm run build`  
**DB:** PostgreSQL via Docker on port **5433** (not SQLite).

When changing billing, tax, or stock, keep work multi-tenant (`shopId`) and transactional.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
