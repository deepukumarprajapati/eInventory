import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { EmptyState, PageHeader } from "@/components/ui";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const { q } = await searchParams;

  const customers = await prisma.customer.findMany({
    where: {
      shopId: current.shop.id,
      ...(q
        ? {
            OR: [
              { phone: { contains: q } },
              { name: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      bills: {
        where: { status: "COMPLETED" },
        select: { grandTotal: true },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Phone is the customer ID for loyalty later"
      />
      <form className="mb-4">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search phone or name"
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
        />
      </form>

      {customers.length === 0 ? (
        <EmptyState
          title="No customers yet"
          body="Attach a phone on the bill screen to start history."
        />
      ) : (
        <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {customers.map((c) => {
            const spend = c.bills.reduce((s, b) => s + b.grandTotal, 0);
            return (
              <li key={c.id}>
                <Link
                  href={`/customers/${c.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-[var(--hover)]"
                >
                  <div>
                    <p className="font-medium">{c.name || "Customer"}</p>
                    <p className="text-xs text-[var(--muted)]">{c.phone}</p>
                  </div>
                  <div className="text-right text-sm">
                    <p>{formatINR(spend)}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {c.bills.length} bills · {c.pointsBalance} pts
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
