import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "ganesh@ganeshstore.in";
  const password = "ganesh123";

  const existing = await prisma.user.findFirst({ where: { email } });
  if (existing) {
    console.log("Ganesh General Store already seeded.");
    console.log(`  Login: ${email} / ${password}`);
    return;
  }

  const passwordHash = await hash(password, 10);

  const shop = await prisma.shop.create({
    data: {
      name: "Ganesh General Store",
      slug: "ganesh-general-store",
      phone: "9876543210",
      address: "Near Bus Stand, Main Road, Pune, Maharashtra 411001",
      gstin: "27AABCG1234D1Z5",
      upiId: "ganeshstore@upi",
      invoicePrefix: "GGS",
      invoiceNext: 1,
      taxInclusive: true,
      lowStockAt: 5,
      onboarded: true,
      users: {
        create: {
          name: "Ganesh Patil",
          email,
          phone: "9876543210",
          passwordHash,
          role: "OWNER",
        },
      },
      taxSlabs: {
        create: [
          { name: "0%", cgstPct: 0, sgstPct: 0, isDefault: false },
          { name: "5%", cgstPct: 2.5, sgstPct: 2.5, isDefault: true },
          { name: "12%", cgstPct: 6, sgstPct: 6, isDefault: false },
          { name: "18%", cgstPct: 9, sgstPct: 9, isDefault: false },
        ],
      },
      loyaltyRule: {
        create: {
          earnRate: 1,
          redeemRate: 1,
          minRedeemPoints: 100,
          maxRedeemPct: 50,
          active: false,
        },
      },
      settings: {
        create: { locale: "en-IN", currency: "INR" },
      },
      categories: {
        create: [
          { name: "Grocery" },
          { name: "Dairy" },
          { name: "Snacks" },
          { name: "Personal Care" },
        ],
      },
    },
    include: {
      users: true,
      taxSlabs: true,
      categories: true,
    },
  });

  const owner = shop.users[0];
  const tax5 = shop.taxSlabs.find((t) => t.name === "5%")!;
  const tax12 = shop.taxSlabs.find((t) => t.name === "12%")!;
  const tax18 = shop.taxSlabs.find((t) => t.name === "18%")!;
  const tax0 = shop.taxSlabs.find((t) => t.name === "0%")!;
  const cat = Object.fromEntries(shop.categories.map((c) => [c.name, c.id]));

  const products = [
    {
      name: "Tata Salt 1kg",
      barcode: "8901058842168",
      unit: "pcs",
      mrp: 30,
      sellPrice: 28,
      costPrice: 24,
      stockQty: 40,
      hsn: "2501",
      taxSlabId: tax5.id,
      categoryId: cat.Grocery,
    },
    {
      name: "Fortune Sunflower Oil 1L",
      barcode: "8901030865563",
      unit: "pcs",
      mrp: 145,
      sellPrice: 138,
      costPrice: 120,
      stockQty: 25,
      hsn: "1512",
      taxSlabId: tax5.id,
      categoryId: cat.Grocery,
    },
    {
      name: "Aashirvaad Atta 5kg",
      barcode: "8901262010014",
      unit: "pcs",
      mrp: 310,
      sellPrice: 295,
      costPrice: 260,
      stockQty: 18,
      hsn: "1101",
      taxSlabId: tax5.id,
      categoryId: cat.Grocery,
    },
    {
      name: "Amul Taaza Milk 500ml",
      barcode: "8901262150123",
      unit: "pcs",
      mrp: 28,
      sellPrice: 27,
      costPrice: 24,
      stockQty: 60,
      hsn: "0401",
      taxSlabId: tax5.id,
      categoryId: cat.Dairy,
    },
    {
      name: "Amul Butter 100g",
      barcode: "8901262000121",
      unit: "pcs",
      mrp: 58,
      sellPrice: 56,
      costPrice: 48,
      stockQty: 30,
      hsn: "0405",
      taxSlabId: tax12.id,
      categoryId: cat.Dairy,
    },
    {
      name: "Parle-G Gold 1kg",
      barcode: "8901719101348",
      unit: "pcs",
      mrp: 120,
      sellPrice: 110,
      costPrice: 95,
      stockQty: 22,
      hsn: "1905",
      taxSlabId: tax18.id,
      categoryId: cat.Snacks,
    },
    {
      name: "Lays Classic Salted 52g",
      barcode: "8901491101837",
      unit: "pcs",
      mrp: 20,
      sellPrice: 20,
      costPrice: 16,
      stockQty: 48,
      hsn: "2005",
      taxSlabId: tax12.id,
      categoryId: cat.Snacks,
    },
    {
      name: "Colgate Strong Teeth 100g",
      barcode: "8901314500012",
      unit: "pcs",
      mrp: 65,
      sellPrice: 62,
      costPrice: 50,
      stockQty: 35,
      hsn: "3306",
      taxSlabId: tax18.id,
      categoryId: cat["Personal Care"],
    },
    {
      name: "Surf Excel Easy Wash 1kg",
      barcode: "8901030861121",
      unit: "pcs",
      mrp: 148,
      sellPrice: 140,
      costPrice: 118,
      stockQty: 16,
      hsn: "3402",
      taxSlabId: tax18.id,
      categoryId: cat["Personal Care"],
    },
    {
      name: "Loose Sugar (per kg)",
      barcode: "GGS0001001",
      unit: "kg",
      mrp: 48,
      sellPrice: 45,
      costPrice: 40,
      stockQty: 100,
      hsn: "1701",
      taxSlabId: tax5.id,
      categoryId: cat.Grocery,
    },
    {
      name: "Local Eggs (per piece)",
      barcode: "GGS0001002",
      unit: "pcs",
      mrp: 7,
      sellPrice: 6,
      costPrice: 5,
      stockQty: 120,
      hsn: "0407",
      taxSlabId: tax0.id,
      categoryId: cat.Grocery,
    },
    {
      name: "Britannia Good Day 200g",
      barcode: "8901063123456",
      unit: "pcs",
      mrp: 40,
      sellPrice: 38,
      costPrice: 32,
      stockQty: 4,
      hsn: "1905",
      taxSlabId: tax18.id,
      categoryId: cat.Snacks,
    },
    {
      name: "Chicco Strawberry Toothpaste 12M-6Y 50g",
      barcode: "8058664132553",
      unit: "pcs",
      mrp: 159,
      sellPrice: 159,
      costPrice: 125,
      stockQty: 20,
      hsn: "3306",
      taxSlabId: tax18.id,
      categoryId: cat["Personal Care"],
    },
  ];

  for (const p of products) {
    const product = await prisma.product.create({
      data: {
        shopId: shop.id,
        ...p,
        active: true,
      },
    });
    await prisma.stockMovement.create({
      data: {
        shopId: shop.id,
        productId: product.id,
        userId: owner.id,
        delta: p.stockQty,
        reason: "ADJUST",
        note: "Opening stock — seed",
      },
    });
  }

  await prisma.user.create({
    data: {
      shopId: shop.id,
      name: "Ramesh Counter",
      email: "ramesh@ganeshstore.in",
      phone: "9876501234",
      passwordHash: await hash("ramesh123", 10),
      role: "CASHIER",
    },
  });

  const customer = await prisma.customer.create({
    data: {
      shopId: shop.id,
      phone: "9988776655",
      name: "Suresh Jadhav",
      pointsBalance: 0,
    },
  });

  const milk = await prisma.product.findFirst({
    where: { shopId: shop.id, barcode: "8901262150123" },
    include: { taxSlab: true },
  });
  const salt = await prisma.product.findFirst({
    where: { shopId: shop.id, barcode: "8901058842168" },
    include: { taxSlab: true },
  });

  if (milk && salt) {
    const billNo = "GGS-0001";
    const lines = [
      { product: milk, qty: 2 },
      { product: salt, qty: 1 },
    ];
    const lineTotals = lines.map(({ product, qty }) => {
      const unitPrice = product.sellPrice;
      const lineTotal = Math.round(unitPrice * qty * 100) / 100;
      const taxPct =
        (product.taxSlab?.cgstPct ?? 0) + (product.taxSlab?.sgstPct ?? 0);
      const taxable =
        taxPct > 0
          ? Math.round((lineTotal / (1 + taxPct / 100)) * 100) / 100
          : lineTotal;
      const taxAmt = Math.round((lineTotal - taxable) * 100) / 100;
      const cgstAmt = Math.round((taxAmt / 2) * 100) / 100;
      return {
        productId: product.id,
        name: product.name,
        hsn: product.hsn,
        qty,
        unitPrice,
        taxPct,
        cgstAmt,
        sgstAmt: Math.round((taxAmt - cgstAmt) * 100) / 100,
        taxAmt,
        lineTotal,
        taxable,
      };
    });

    const subtotal = lineTotals.reduce((s, l) => s + l.taxable, 0);
    const taxTotal = lineTotals.reduce((s, l) => s + l.taxAmt, 0);
    const grandTotal = lineTotals.reduce((s, l) => s + l.lineTotal, 0);

    const bill = await prisma.bill.create({
      data: {
        shopId: shop.id,
        userId: owner.id,
        customerId: customer.id,
        billNo,
        subtotal: Math.round(subtotal * 100) / 100,
        taxTotal: Math.round(taxTotal * 100) / 100,
        discount: 0,
        grandTotal: Math.round(grandTotal * 100) / 100,
        paymentMode: "UPI",
        paidCash: 0,
        paidUpi: Math.round(grandTotal * 100) / 100,
        paidCard: 0,
        items: {
          create: lineTotals.map(
            ({ taxable: _t, ...item }) => item,
          ),
        },
        payments: {
          create: [{ mode: "UPI", amount: Math.round(grandTotal * 100) / 100 }],
        },
      },
    });

    for (const line of lineTotals) {
      await prisma.product.update({
        where: { id: line.productId },
        data: { stockQty: { decrement: line.qty } },
      });
      await prisma.stockMovement.create({
        data: {
          shopId: shop.id,
          productId: line.productId,
          userId: owner.id,
          delta: -line.qty,
          reason: "SALE",
          refType: "bill",
          refId: bill.id,
        },
      });
    }

    await prisma.shop.update({
      where: { id: shop.id },
      data: { invoiceNext: 2 },
    });
  }

  console.log("Seeded Ganesh General Store");
  console.log(`  Owner login:  ${email} / ${password}`);
  console.log("  Cashier login: ramesh@ganeshstore.in / ramesh123");
  console.log("  Sample customer phone: 9988776655 (Suresh Jadhav)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
