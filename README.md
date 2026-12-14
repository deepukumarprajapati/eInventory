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
npm run db:push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), register a shop, finish onboarding, add products, then bill from **POS**.

### Demo shop (seed)

```bash
npm run db:seed
```

| Role | Email | Password |
|------|-------|----------|
| Owner — Ganesh General Store | `ganesh@ganeshstore.in` | `ganesh123` |
| Cashier | `ramesh@ganeshstore.in` | `ramesh123` |

Seed includes 12 products with barcodes, GST slabs, sample customer `9988776655`, and one sample bill.

## Stack

- Next.js (App Router) + Tailwind
- Prisma + SQLite (local). Switch `DATABASE_URL` to PostgreSQL when ready.
- JWT session cookie (`AUTH_SECRET`)

## Phase 2 (next)

Loyalty earn/redeem with portal min points, customer mobile catalog + advance orders, WhatsApp Business API.

## Docs for humans & AI

- [`docs/AI_CONTEXT.md`](docs/AI_CONTEXT.md) — product, phases, architecture, conventions (read this in new AI chats)
- [`AGENTS.md`](AGENTS.md) — short agent entrypoint + Next.js notes
- [`.cursor/rules/`](.cursor/rules/) — always-on Cursor rules for scope and code patterns
