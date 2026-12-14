import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { PageHeader } from "@/components/ui";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const { id } = await params;

  const customer = await prisma.customer.findFirst({
    where: { id, shopId: current.shop.id },
    include: {
      bills: {
        orderBy: { billedAt: "desc" },
        take: 50,
      },
    },
  });
  if (!customer) notFound();

  const spend = customer.bills
    .filter((b) => b.status === "COMPLETED")
    .reduce((s, b) => s + b.grandTotal, 0);

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <PageHeader
        title={customer.name || customer.phone}
        subtitle={`${customer.phone} · ${customer.pointsBalance} points (Phase 2 redeem)`}
      />
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <p className="text-xs text-[var(--muted)]">Lifetime spend</p>
        <p className="text-2xl font-semibold">{formatINR(spend)}</p>
      </div>
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <h2 className="border-b border-[var(--border)] px-4 py-3 text-sm font-semibold">
          Bill history
        </h2>
        <ul className="divide-y divide-[var(--border)]">
          {customer.bills.map((b) => (
            <li key={b.id}>
              <Link
                href={`/bills/${b.id}`}
                className="flex justify-between px-4 py-3 text-sm hover:bg-[var(--hover)]"
              >
                <span>
                  {b.billNo}
                  {b.status === "VOID" ? " (void)" : ""}
                </span>
                <span>{formatINR(b.grandTotal)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
