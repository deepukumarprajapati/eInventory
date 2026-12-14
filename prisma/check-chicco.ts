import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const shops = await prisma.shop.findMany({
    select: { id: true, name: true, slug: true },
  });
  console.log("shops:", shops);

  for (const s of shops) {
    const chicco = await prisma.product.findMany({
      where: {
        shopId: s.id,
        OR: [
          { barcode: "8058664132553" },
          { name: { contains: "Chicco", mode: "insensitive" } },
        ],
      },
    });
    const total = await prisma.product.count({ where: { shopId: s.id } });
    console.log(`\n${s.name} (${s.slug}) products=${total}`);
    console.log("chicco rows:", chicco);
  }

  const users = await prisma.user.findMany({
    select: { email: true, shopId: true, role: true },
  });
  console.log("\nusers:", users);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
