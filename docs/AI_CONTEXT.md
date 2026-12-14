# eInventory — AI context

Read this before changing the app. Keep it updated when product scope or architecture shifts.

## What this product is

**eInventory** is a multi-tenant, mobile-responsive web portal for Indian **kirana / general stores / small shops**.

Shop owners and staff use it for:

- Inventory with barcodes
- POS billing (cash / UPI / card / mixed)
- Configurable GST (tax slabs as data, not hardcoded rates)
- Customers by phone + bill history
- Day sales dashboard + per-staff history
- Invoice share via public link + WhatsApp (`wa.me`)
- Multi-user staff (owner / manager / cashier)

Customers (Phase 2) will browse stock, place advance orders, and use loyalty points.

## Market / UX constraints

- Primary device: cheap Android phones at the counter
- Phone number = customer identity
- Currency: INR (`en-IN` formatting)
- Tax: CGST + SGST (IGST field reserved); inclusive vs exclusive prices per shop
- Hindi + English labels planned; English-first today
- Do not hardcode GST % in UI components — always from `TaxSlab`

## Phases

| Phase | Status | Scope |
|-------|--------|--------|
| **1** | In progress / MVP shipped | Auth, products, POS, GST invoice, customers, staff, day dashboard, WhatsApp share link, loyalty **tables stubbed** |
| **2** | Not started | Loyalty earn/redeem (portal `minRedeemPoints`, default 100), customer mobile catalog + cart, advance orders → notify shop → bill |
| **3** | Later | Purchases/suppliers, offline POS, WhatsApp Business API, deeper reports |
| **4** | Later | Tax template push from SaaS admin, e-invoice, multi-store |

**Do not build Phase 2+ features unless the user asks.** Prefer finishing Phase 1 polish first.

## Roles

| Role | Access |
|------|--------|
| `OWNER` | Full shop: settings, staff, void bills, reports |
| `MANAGER` | Settings, staff, void; no SaaS-level admin |
| `CASHIER` | POS, products view/edit as allowed, own bill history; **cannot** void or open Settings/Staff |

Every business row is scoped by `shopId`. Never query without tenant scope.

## Tech stack

- **Next.js 16** App Router (`src/app`), TypeScript, Tailwind v4
- **Prisma 6** + **PostgreSQL 16** via Docker (`docker compose up -d`, port **5433**). Same pattern as Atlas/`product-catalog`; Redis not required yet.
- Auth: JWT in httpOnly cookie (`einventory_session`) via `jose` + `bcryptjs`
- Request gate: `src/proxy.ts` (Next 16 renamed middleware → **proxy**; do not add `middleware.ts`)
- Server actions under `src/lib/actions/*`
- Money helpers: `src/lib/money.ts`; tax math: `src/lib/tax.ts`

**Next.js docs for this install live in** `node_modules/next/dist/docs/` — read them when unsure; this major version differs from training data.

## Important paths

```
src/app/(auth)/          login, register
src/app/(shop)/          dashboard, pos, products, customers, bills, staff, settings, onboarding
src/app/invoice/[token]  public invoice (no login)
src/lib/actions/         server mutations
src/lib/auth.ts          session helpers, roles
src/lib/session.ts       JWT cookie
src/proxy.ts             auth redirects
prisma/schema.prisma     multi-tenant schema + Phase 2 stubs
prisma/seed.ts           Ganesh General Store demo
docs/AI_CONTEXT.md       this file
.cursor/rules/           Cursor agent rules
```

## Data model (mental map)

- `Shop` → tenant root (`slug`, GSTIN, UPI, `invoicePrefix` / `invoiceNext`, `taxInclusive`)
- `User` → staff login (`role`, `active`)
- `Product` → barcode unique per shop, `taxSlabId`, stock
- `Bill` + `BillItem` + `Payment` → immutable line snapshots; `publicToken` for invoice URL
- `Customer` → unique `(shopId, phone)`; `pointsBalance` reserved
- `TaxSlab` → CGST/SGST % editable in Settings
- `LoyaltyRule` / `PointLedger` / `Order` — **tables exist; UI inactive until Phase 2**

Billing must run in a **single DB transaction**: create bill, decrement stock, write `StockMovement`.

## Database (local)

```bash
npm run db:setup   # docker compose up + prisma db push + seed
# or: npm run db:up && npm run db:push && npm run db:seed
```

- Postgres container: `einventory-postgres` on **localhost:5433**
- Credentials: user/pass/db `einventory` (see `.env.example`)
- Old SQLite `prisma/dev.db` is obsolete — safe to delete

## Demo seed

- Owner: `ganesh@ganeshstore.in` / `ganesh123` — **Ganesh General Store**
- Cashier: `ramesh@ganeshstore.in` / `ramesh123`

## Conventions for AI changes

1. Keep UI mobile-first; POS sticky charge bar must work ~360px width.
2. Prefer server components + server actions; client only for interactive POS/forms.
3. Revalidate paths after mutations (`revalidatePath`).
4. Void bills: owner/manager only; restock via `VOID_RESTOCK` movements.
5. Loyalty: never only bump `pointsBalance` — always write `PointLedger` when implementing Phase 2.
6. Do not enable `cacheComponents` without Suspense boundaries around cookie/DB reads (disabled for Phase 1).
7. Secrets stay in `.env` (not committed). Use `.env.example` for keys only.
8. Do not rewrite Next.js auto-blocks inside `AGENTS.md` (`BEGIN:nextjs-agent-*`); add project notes outside those markers or in `docs/`.

## Out of scope (unless requested)

- Native mobile apps
- WhatsApp Business API automation
- Tally/Zoho full sync
- Multi-store chains
- Offline-first sync engine
