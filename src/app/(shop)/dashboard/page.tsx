import Link from "next/link";
import { redirect } from "next/navigation";
import { startOfDay, endOfDay } from "date-fns";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { Button, EmptyState, PageHeader, StatCard } from "@/components/ui";

export default async function DashboardPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  if (!current.shop.onboarded) redirect("/onboarding");

  const shopId = current.shop.id;
  const from = startOfDay(new Date());
  const to = endOfDay(new Date());

  const bills = await prisma.bill.findMany({
    where: {
      shopId,
      status: "COMPLETED",
      billedAt: { gte: from, lte: to },
    },
    include: { user: true, items: true },
    orderBy: { billedAt: "desc" },
  });

  const sales = bills.reduce((s, b) => s + b.grandTotal, 0);
  const tax = bills.reduce((s, b) => s + b.taxTotal, 0);
  const cash = bills.reduce((s, b) => s + b.paidCash, 0);
  const upi = bills.reduce((s, b) => s + b.paidUpi, 0);
  const avg = bills.length ? sales / bills.length : 0;

  const byStaff = new Map<string, { name: string; total: number; count: number }>();
  for (const b of bills) {
    const row = byStaff.get(b.userId) ?? {
      name: b.user.name,
      total: 0,
      count: 0,
    };
    row.total += b.grandTotal;
    row.count += 1;
    byStaff.set(b.userId, row);
  }

  const productQty = new Map<string, { name: string; qty: number }>();
  for (const b of bills) {
    for (const item of b.items) {
      const key = item.productId ?? item.name;
      const row = productQty.get(key) ?? { name: item.name, qty: 0 };
      row.qty += item.qty;
      productQty.set(key, row);
    }
  }
  const topProducts = [...productQty.values()]
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  const productCount = await prisma.product.count({
    where: { shopId, active: true },
  });

  return (
    <div>
      <PageHeader
        title="Today"
        subtitle={new Date().toLocaleDateString("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "short",
        })}
        action={
          <Link href="/pos">
            <Button>New bill</Button>
          </Link>
        }
      />

      {productCount === 0 ? (
        <EmptyState
          title="Add products to start billing"
          body="Create a few items with barcodes, then open POS."
          action={
            <Link href="/products/new">
              <Button>Add product</Button>
            </Link>
          }
        />
      ) : null}

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Sales" value={formatINR(sales)} />
        <StatCard label="Bills" value={String(bills.length)} />
        <StatCard label="Avg bill" value={formatINR(avg)} />
        <StatCard label="Tax collected" value={formatINR(tax)} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Cash" value={formatINR(cash)} />
        <StatCard label="UPI" value={formatINR(upi)} />
        <StatCard
          label="Card"
          value={formatINR(bills.reduce((s, b) => s + b.paidCard, 0))}
        />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-sm font-semibold">Staff today</h2>
          <ul className="mt-3 space-y-2">
            {[...byStaff.values()].length === 0 ? (
              <li className="text-sm text-[var(--muted)]">No bills yet</li>
            ) : (
              [...byStaff.values()].map((s) => (
                <li
                  key={s.name}
                  className="flex items-center justify-between text-sm"
                >
                  <span>
                    {s.name}{" "}
                    <span className="text-[var(--muted)]">({s.count})</span>
                  </span>
                  <span className="font-medium">{formatINR(s.total)}</span>
                </li>
              ))
            )}
          </ul>
        </section>
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-sm font-semibold">Top products</h2>
          <ul className="mt-3 space-y-2">
            {topProducts.length === 0 ? (
              <li className="text-sm text-[var(--muted)]">No sales yet</li>
            ) : (
              topProducts.map((p) => (
                <li
                  key={p.name}
                  className="flex items-center justify-between text-sm"
                >
                  <span>{p.name}</span>
                  <span className="font-medium">{p.qty} sold</span>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
