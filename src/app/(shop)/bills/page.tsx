import Link from "next/link";
import { redirect } from "next/navigation";
import { startOfDay, endOfDay, subDays } from "date-fns";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { EmptyState, PageHeader } from "@/components/ui";

export default async function BillsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const { range } = await searchParams;

  const to = endOfDay(new Date());
  const from =
    range === "7d"
      ? startOfDay(subDays(new Date(), 6))
      : startOfDay(new Date());

  const bills = await prisma.bill.findMany({
    where: {
      shopId: current.shop.id,
      billedAt: { gte: from, lte: to },
      ...(current.session.role === "CASHIER"
        ? { userId: current.session.userId }
        : {}),
    },
    include: { user: true, customer: true },
    orderBy: { billedAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <PageHeader title="Bills" subtitle="History & reprints" />
      <div className="mb-4 flex gap-2 text-sm">
        <Link
          href="/bills"
          className={`rounded-lg px-3 py-1.5 ${
            range !== "7d"
              ? "bg-[var(--accent)] text-white"
              : "border border-[var(--border)]"
          }`}
        >
          Today
        </Link>
        <Link
          href="/bills?range=7d"
          className={`rounded-lg px-3 py-1.5 ${
            range === "7d"
              ? "bg-[var(--accent)] text-white"
              : "border border-[var(--border)]"
          }`}
        >
          7 days
        </Link>
      </div>

      {bills.length === 0 ? (
        <EmptyState title="No bills in this range" />
      ) : (
        <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {bills.map((b) => (
            <li key={b.id}>
              <Link
                href={`/bills/${b.id}`}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--hover)]"
              >
                <div>
                  <p className="font-medium">
                    {b.billNo}
                    {b.status === "VOID" ? (
                      <span className="ml-2 text-xs text-red-600">VOID</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {b.billedAt.toLocaleString("en-IN")} · {b.user.name}
                    {b.customer?.phone ? ` · ${b.customer.phone}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium">{formatINR(b.grandTotal)}</p>
                  <p className="text-xs text-[var(--muted)]">{b.paymentMode}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
