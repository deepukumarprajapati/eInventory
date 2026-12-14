import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { Button, EmptyState, PageHeader } from "@/components/ui";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  const products = await prisma.product.findMany({
    where: {
      shopId: current.shop.id,
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { barcode: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { taxSlab: true },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={`${products.length} item${products.length === 1 ? "" : "s"} · ${current.shop.name}`}
        action={
          <Link href="/products/new">
            <Button>Add</Button>
          </Link>
        }
      />

      <form className="mb-4 flex gap-2" action="/products" method="get">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search name or barcode (e.g. chicco)"
          className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
        {query ? (
          <Link href="/products">
            <Button type="button" variant="ghost">
              Clear
            </Button>
          </Link>
        ) : null}
      </form>

      {products.length === 0 ? (
        <EmptyState
          title={query ? `No products for “${query}”` : "No products yet"}
          body={
            query
              ? "Clear search or add the item with Add."
              : "Add items with barcode for fast billing."
          }
          action={
            query ? (
              <Link href="/products">
                <Button variant="secondary">Show all products</Button>
              </Link>
            ) : (
              <Link href="/products/new">
                <Button>Add first product</Button>
              </Link>
            )
          }
        />
      ) : (
        <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          {products.map((p) => {
            const low = p.stockQty <= current.shop.lowStockAt;
            return (
              <li key={p.id}>
                <Link
                  href={`/products/${p.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--hover)]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {p.name}
                      {!p.active ? (
                        <span className="ml-2 text-xs text-[var(--muted)]">
                          inactive
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-[var(--muted)]">
                      {p.barcode || "No barcode"} · {p.taxSlab?.name ?? "0%"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatINR(p.sellPrice)}</p>
                    <p
                      className={`text-xs ${
                        low ? "text-amber-700" : "text-[var(--muted)]"
                      }`}
                    >
                      Stock {p.stockQty} {p.unit}
                      {low ? " · low" : ""}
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
