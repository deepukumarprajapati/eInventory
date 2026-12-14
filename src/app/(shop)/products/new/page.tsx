import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";
import { ProductForm } from "@/components/product-form";

export default async function NewProductPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/login");

  const taxSlabs = await prisma.taxSlab.findMany({
    where: { shopId: current.shop.id },
    orderBy: { cgstPct: "asc" },
  });

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Add product" subtitle="Barcode helps POS go faster" />
      <ProductForm taxSlabs={taxSlabs} />
    </div>
  );
}
