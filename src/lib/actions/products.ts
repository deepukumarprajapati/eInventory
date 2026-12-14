"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "./auth";

export async function upsertProduct(formData: FormData): Promise<ActionResult> {
  const session = await requireSession();
  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  const barcode = String(formData.get("barcode") || "").trim() || null;
  const unit = String(formData.get("unit") || "pcs").trim() || "pcs";
  const sellPrice = Number(formData.get("sellPrice") || 0);
  const mrp = formData.get("mrp") ? Number(formData.get("mrp")) : null;
  const costPrice = formData.get("costPrice")
    ? Number(formData.get("costPrice"))
    : null;
  const stockQty = Number(formData.get("stockQty") || 0);
  const hsn = String(formData.get("hsn") || "").trim() || null;
  const taxSlabId = String(formData.get("taxSlabId") || "") || null;
  const active = formData.get("active") === "on";

  if (!name || sellPrice <= 0) {
    return { ok: false, error: "Name and sell price are required." };
  }

  if (barcode) {
    const dup = await prisma.product.findFirst({
      where: {
        shopId: session.shopId,
        barcode,
        NOT: id ? { id } : undefined,
      },
    });
    if (dup) return { ok: false, error: "Barcode already used in this shop." };
  }

  if (id) {
    const existing = await prisma.product.findFirst({
      where: { id, shopId: session.shopId },
    });
    if (!existing) return { ok: false, error: "Product not found." };

    const delta = stockQty - existing.stockQty;
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          name,
          barcode,
          unit,
          sellPrice,
          mrp,
          costPrice,
          stockQty,
          hsn,
          taxSlabId,
          active,
        },
      });
      if (delta !== 0) {
        await tx.stockMovement.create({
          data: {
            shopId: session.shopId,
            productId: id,
            userId: session.userId,
            delta,
            reason: "ADJUST",
            note: "Stock set via product edit",
          },
        });
      }
    });
  } else {
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          shopId: session.shopId,
          name,
          barcode,
          unit,
          sellPrice,
          mrp,
          costPrice,
          stockQty,
          hsn,
          taxSlabId,
          active,
        },
      });
      if (stockQty !== 0) {
        await tx.stockMovement.create({
          data: {
            shopId: session.shopId,
            productId: product.id,
            userId: session.userId,
            delta: stockQty,
            reason: "ADJUST",
            note: "Opening stock",
          },
        });
      }
    });
  }

  revalidatePath("/products");
  redirect("/products");
}

export async function adjustStock(formData: FormData): Promise<ActionResult> {
  const session = await requireSession();
  const productId = String(formData.get("productId") || "");
  const mode = String(formData.get("mode") || "add");
  const qty = Number(formData.get("qty") || 0);
  const note = String(formData.get("note") || "").trim() || null;

  if (!productId || qty <= 0) {
    return { ok: false, error: "Product and positive qty required." };
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, shopId: session.shopId },
  });
  if (!product) return { ok: false, error: "Product not found." };

  let delta = qty;
  let newQty = product.stockQty + qty;
  if (mode === "remove") {
    delta = -qty;
    newQty = product.stockQty - qty;
  } else if (mode === "set") {
    delta = qty - product.stockQty;
    newQty = qty;
  }

  await prisma.$transaction([
    prisma.product.update({
      where: { id: productId },
      data: { stockQty: newQty },
    }),
    prisma.stockMovement.create({
      data: {
        shopId: session.shopId,
        productId,
        userId: session.userId,
        delta,
        reason: mode === "remove" ? "DAMAGE" : "ADJUST",
        note,
      },
    }),
  ]);

  revalidatePath("/products");
  return { ok: true };
}
