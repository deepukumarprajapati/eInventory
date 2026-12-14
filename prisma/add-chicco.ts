import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/** Confirmed GTIN 8058664132553 — Chicco Strawberry Toothpaste 12M–6Y 50g */
const PRODUCT = {
  barcode: "8058664132553",
  name: "Chicco Strawberry Toothpaste 12M-6Y 50g",
  unit: "pcs",
  mrp: 159,
  sellPrice: 159,
  costPrice: 125,
  stockQty: 20,
  hsn: "3306",
};

async function main() {
  const shop = await prisma.shop.findFirst({
    where: { slug: "ganesh-general-store" },
  });
  if (!shop) {
    throw new Error("Ganesh General Store not found. Run npm run db:seed first.");
  }

  const tax = await prisma.taxSlab.findFirst({
    where: { shopId: shop.id, name: "18%" },
  });
  const cat = await prisma.category.findFirst({
    where: { shopId: shop.id, name: "Personal Care" },
  });
  const owner = await prisma.user.findFirst({
    where: { shopId: shop.id, role: "OWNER" },
  });

  const existing = await prisma.product.findFirst({
    where: { shopId: shop.id, barcode: PRODUCT.barcode },
  });

  if (existing) {
    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: {
        name: PRODUCT.name,
        unit: PRODUCT.unit,
        mrp: PRODUCT.mrp,
        sellPrice: PRODUCT.sellPrice,
        costPrice: PRODUCT.costPrice,
        stockQty: PRODUCT.stockQty,
        hsn: PRODUCT.hsn,
        taxSlabId: tax?.id ?? null,
        categoryId: cat?.id ?? null,
        active: true,
      },
    });
    console.log(
      `Updated: ${updated.name} | barcode ${updated.barcode} | MRP ₹${updated.mrp} | sell ₹${updated.sellPrice} | stock ${updated.stockQty}`,
    );
    return;
  }

  const product = await prisma.product.create({
    data: {
      shopId: shop.id,
      ...PRODUCT,
      taxSlabId: tax?.id ?? null,
      categoryId: cat?.id ?? null,
      active: true,
    },
  });

  await prisma.stockMovement.create({
    data: {
      shopId: shop.id,
      productId: product.id,
      userId: owner?.id,
      delta: PRODUCT.stockQty,
      reason: "ADJUST",
      note: "Opening stock — Chicco Strawberry Toothpaste 50g",
    },
  });

  console.log(
    `Created: ${product.name} | barcode ${product.barcode} | MRP ₹${product.mrp} | sell ₹${product.sellPrice} | stock ${product.stockQty}`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
