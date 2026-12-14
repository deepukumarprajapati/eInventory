import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";
import { PosClient } from "@/components/pos-client";

export default async function PosPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  if (!current.shop.onboarded) redirect("/onboarding");

  const products = await prisma.product.findMany({
    where: { shopId: current.shop.id, active: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      barcode: true,
      sellPrice: true,
      stockQty: true,
      unit: true,
    },
  });

  return (
    <div>
      <PageHeader
        title="Counter billing"
        subtitle="Scan → cart → charge. Camera, USB gun, or tap products."
      />
      <PosClient products={products} taxInclusive={current.shop.taxInclusive} />
    </div>
  );
}
