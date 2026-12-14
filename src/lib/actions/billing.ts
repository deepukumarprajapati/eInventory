"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { round2 } from "@/lib/money";
import { calcLineTax } from "@/lib/tax";
import type { ActionResult } from "./auth";
import type { PaymentMode } from "@prisma/client";

export type BillLineInput = {
  productId: string;
  qty: number;
  unitPrice?: number;
};

export async function createBill(input: {
  lines: BillLineInput[];
  customerPhone?: string;
  customerName?: string;
  paymentMode: PaymentMode;
  paidCash?: number;
  paidUpi?: number;
  paidCard?: number;
  discount?: number;
}): Promise<ActionResult & { billId?: string; publicToken?: string }> {
  const session = await requireSession();

  if (!input.lines?.length) {
    return { ok: false, error: "Add at least one item." };
  }

  const shop = await prisma.shop.findUniqueOrThrow({
    where: { id: session.shopId },
  });

  const productIds = input.lines.map((l) => l.productId);
  const products = await prisma.product.findMany({
    where: { shopId: session.shopId, id: { in: productIds }, active: true },
    include: { taxSlab: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  let customerId: string | undefined;
  const phone = input.customerPhone?.trim();
  if (phone) {
    const customer = await prisma.customer.upsert({
      where: {
        shopId_phone: { shopId: session.shopId, phone },
      },
      create: {
        shopId: session.shopId,
        phone,
        name: input.customerName?.trim() || null,
      },
      update: {
        name: input.customerName?.trim() || undefined,
      },
    });
    customerId = customer.id;
  }

  type Prepared = {
    productId: string;
    name: string;
    hsn: string | null;
    qty: number;
    unitPrice: number;
    taxPct: number;
    cgstAmt: number;
    sgstAmt: number;
    taxAmt: number;
    lineTotal: number;
    taxable: number;
  };

  const prepared: Prepared[] = [];
  for (const line of input.lines) {
    const product = byId.get(line.productId);
    if (!product) return { ok: false, error: "Product missing or inactive." };
    if (line.qty <= 0) return { ok: false, error: "Invalid quantity." };

    const unitPrice = line.unitPrice ?? product.sellPrice;
    const cgst = product.taxSlab?.cgstPct ?? 0;
    const sgst = product.taxSlab?.sgstPct ?? 0;
    const tax = calcLineTax({
      unitPrice,
      qty: line.qty,
      cgstPct: cgst,
      sgstPct: sgst,
      taxInclusive: shop.taxInclusive,
    });

    prepared.push({
      productId: product.id,
      name: product.name,
      hsn: product.hsn,
      qty: line.qty,
      unitPrice,
      taxPct: cgst + sgst,
      cgstAmt: tax.cgstAmt,
      sgstAmt: tax.sgstAmt,
      taxAmt: tax.taxAmt,
      lineTotal: tax.lineTotal,
      taxable: tax.taxable,
    });
  }

  const subtotal = round2(prepared.reduce((s, l) => s + l.taxable, 0));
  const taxTotal = round2(prepared.reduce((s, l) => s + l.taxAmt, 0));
  const discount = round2(input.discount ?? 0);
  const grandTotal = round2(
    prepared.reduce((s, l) => s + l.lineTotal, 0) - discount,
  );

  if (grandTotal < 0) return { ok: false, error: "Discount too high." };

  let paidCash = round2(input.paidCash ?? 0);
  let paidUpi = round2(input.paidUpi ?? 0);
  let paidCard = round2(input.paidCard ?? 0);

  if (input.paymentMode === "CASH" && paidCash <= 0) paidCash = grandTotal;
  if (input.paymentMode === "UPI" && paidUpi <= 0) paidUpi = grandTotal;
  if (input.paymentMode === "CARD" && paidCard <= 0) paidCard = grandTotal;

  const paidSum = round2(paidCash + paidUpi + paidCard);
  if (Math.abs(paidSum - grandTotal) > 0.05) {
    return { ok: false, error: "Paid amount must match bill total." };
  }

  const bill = await prisma.$transaction(async (tx) => {
    const updated = await tx.shop.update({
      where: { id: session.shopId },
      data: { invoiceNext: { increment: 1 } },
    });
    const billNo = `${shop.invoicePrefix}-${String(updated.invoiceNext - 1).padStart(4, "0")}`;

    const created = await tx.bill.create({
      data: {
        shopId: session.shopId,
        userId: session.userId,
        customerId,
        billNo,
        subtotal,
        taxTotal,
        discount,
        grandTotal,
        paymentMode: input.paymentMode,
        paidCash,
        paidUpi,
        paidCard,
        items: {
          create: prepared.map((l) => ({
            productId: l.productId,
            name: l.name,
            hsn: l.hsn,
            qty: l.qty,
            unitPrice: l.unitPrice,
            taxPct: l.taxPct,
            cgstAmt: l.cgstAmt,
            sgstAmt: l.sgstAmt,
            taxAmt: l.taxAmt,
            lineTotal: l.lineTotal,
          })),
        },
        payments: {
          create: [
            ...(paidCash > 0
              ? [{ mode: "CASH" as const, amount: paidCash }]
              : []),
            ...(paidUpi > 0 ? [{ mode: "UPI" as const, amount: paidUpi }] : []),
            ...(paidCard > 0
              ? [{ mode: "CARD" as const, amount: paidCard }]
              : []),
          ],
        },
      },
    });

    for (const line of prepared) {
      await tx.product.update({
        where: { id: line.productId },
        data: { stockQty: { decrement: line.qty } },
      });
      await tx.stockMovement.create({
        data: {
          shopId: session.shopId,
          productId: line.productId,
          userId: session.userId,
          delta: -line.qty,
          reason: "SALE",
          refType: "bill",
          refId: created.id,
        },
      });
    }

    return created;
  });

  revalidatePath("/dashboard");
  revalidatePath("/bills");
  revalidatePath("/products");
  revalidatePath("/pos");

  return { ok: true, billId: bill.id, publicToken: bill.publicToken };
}

export async function voidBill(
  billId: string,
  reason: string,
): Promise<ActionResult> {
  const session = await requireSession();
  if (session.role === "CASHIER") {
    return { ok: false, error: "Cashiers cannot void bills." };
  }

  const bill = await prisma.bill.findFirst({
    where: { id: billId, shopId: session.shopId },
    include: { items: true },
  });
  if (!bill) return { ok: false, error: "Bill not found." };
  if (bill.status === "VOID") return { ok: false, error: "Already voided." };

  await prisma.$transaction(async (tx) => {
    await tx.bill.update({
      where: { id: billId },
      data: { status: "VOID", voidReason: reason.trim() || "Voided" },
    });
    for (const item of bill.items) {
      if (!item.productId) continue;
      await tx.product.update({
        where: { id: item.productId },
        data: { stockQty: { increment: item.qty } },
      });
      await tx.stockMovement.create({
        data: {
          shopId: session.shopId,
          productId: item.productId,
          userId: session.userId,
          delta: item.qty,
          reason: "VOID_RESTOCK",
          refType: "bill",
          refId: billId,
          note: reason,
        },
      });
    }
  });

  revalidatePath("/bills");
  revalidatePath(`/bills/${billId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}
