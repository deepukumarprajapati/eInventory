# eInventory

Mobile-responsive billing & inventory portal for Indian kirana / general stores.

## Phase 1 (this repo)

- Shop owner register / staff login
- Products with barcode + stock adjust
- POS billing (cash / UPI / card / mixed) with configurable GST slabs
- Customers by phone + bill history
- Day sales dashboard + per-staff totals
- Public invoice link + WhatsApp share
- Multi-user staff with roles (owner / manager / cashier)
- Loyalty tables stubbed (min redeem default 100) for Phase 2

## Quick start

```bash
npm install
cp .env.example .env
npm run db:setup    # Docker Postgres + schema + Ganesh seed
npm run dev
```

Requires **Docker**. Postgres listens on **localhost:5433** (avoids clashing with Atlas on 5432).

Open [http://localhost:3000](http://localhost:3000), then sign in with the demo shop (or register a new one).

### Demo shop (seed)

| Role | Email | Password |
|------|-------|----------|
| Owner — Ganesh General Store | `ganesh@ganeshstore.in` | `ganesh123` |
| Cashier | `ramesh@ganeshstore.in` | `ramesh123` |

Seed includes 12 products with barcodes, GST slabs, sample customer `9988776655`, and one sample bill. Re-seed: `npm run db:seed`.

## Stack

- Next.js (App Router) + Tailwind
- Prisma + **PostgreSQL 16** (Docker) — same approach as `product-catalog` / Atlas
- JWT session cookie (`AUTH_SECRET`)
- Redis not used yet (add later if needed for queues/cache)

## Phase 2 (next)

Loyalty earn/redeem with portal min points, customer mobile catalog + advance orders, WhatsApp Business API.

## Docs for humans & AI

- [`docs/AI_CONTEXT.md`](docs/AI_CONTEXT.md) — product, phases, architecture, conventions (read this in new AI chats)
- [`AGENTS.md`](AGENTS.md) — short agent entrypoint + Next.js notes
- [`.cursor/rules/`](.cursor/rules/) — always-on Cursor rules for scope and code patterns
