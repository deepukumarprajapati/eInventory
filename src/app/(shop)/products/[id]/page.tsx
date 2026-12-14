import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";
import { ProductForm } from "@/components/product-form";
import { AdjustStockForm } from "@/components/adjust-stock-form";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: { id, shopId: current.shop.id },
  });
  if (!product) notFound();

  const taxSlabs = await prisma.taxSlab.findMany({
    where: { shopId: current.shop.id },
    orderBy: { cgstPct: "asc" },
  });

  const moves = await prisma.stockMovement.findMany({
    where: { productId: id, shopId: current.shop.id },
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { user: true },
  });

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <PageHeader title={product.name} subtitle="Edit & stock" />
      <ProductForm taxSlabs={taxSlabs} product={product} />
      <AdjustStockForm productId={product.id} />
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <h2 className="text-sm font-semibold">Recent stock moves</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {moves.length === 0 ? (
            <li className="text-[var(--muted)]">No movements</li>
          ) : (
            moves.map((m) => (
              <li key={m.id} className="flex justify-between gap-2">
                <span>
                  {m.reason} {m.delta > 0 ? "+" : ""}
                  {m.delta}
                  {m.user ? ` · ${m.user.name}` : ""}
                </span>
                <span className="text-[var(--muted)]">
                  {m.createdAt.toLocaleString("en-IN")}
                </span>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
