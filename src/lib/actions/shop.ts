"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole, requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "./auth";

export async function completeOnboarding(formData: FormData): Promise<void> {
  const session = await requireRole(["OWNER", "MANAGER"]);

  const address = String(formData.get("address") || "").trim();
  const gstin = String(formData.get("gstin") || "").trim().toUpperCase();
  const upiId = String(formData.get("upiId") || "").trim();
  const invoicePrefix = String(formData.get("invoicePrefix") || "INV")
    .trim()
    .toUpperCase()
    .slice(0, 8);
  const taxInclusive = formData.get("taxInclusive") === "on";

  await prisma.shop.update({
    where: { id: session.shopId },
    data: {
      address: address || null,
      gstin: gstin || null,
      upiId: upiId || null,
      invoicePrefix: invoicePrefix || "INV",
      taxInclusive,
      onboarded: true,
    },
  });

  redirect("/dashboard");
}

export async function updateShopSettings(formData: FormData): Promise<void> {
  const session = await requireRole(["OWNER", "MANAGER"]);

  await prisma.shop.update({
    where: { id: session.shopId },
    data: {
      name: String(formData.get("name") || "").trim() || undefined,
      phone: String(formData.get("phone") || "").trim() || null,
      address: String(formData.get("address") || "").trim() || null,
      gstin: String(formData.get("gstin") || "").trim().toUpperCase() || null,
      upiId: String(formData.get("upiId") || "").trim() || null,
      invoicePrefix:
        String(formData.get("invoicePrefix") || "INV")
          .trim()
          .toUpperCase()
          .slice(0, 8) || "INV",
      taxInclusive: formData.get("taxInclusive") === "on",
      lowStockAt: Number(formData.get("lowStockAt") || 5) || 5,
    },
  });

  revalidatePath("/settings");
}

export async function createStaff(formData: FormData): Promise<ActionResult> {
  const session = await requireRole(["OWNER", "MANAGER"]);
  const { hashPassword } = await import("@/lib/auth");

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const phone = String(formData.get("phone") || "").trim();
  const password = String(formData.get("password") || "");
  const role = String(formData.get("role") || "CASHIER");

  if (!name || !email || password.length < 6) {
    return { ok: false, error: "Name, email, and password (6+) required." };
  }

  const taken = await prisma.user.findFirst({ where: { email } });
  if (taken) return { ok: false, error: "Email already in use." };

  if (role === "OWNER" && session.role !== "OWNER") {
    return { ok: false, error: "Only owner can create another owner." };
  }

  await prisma.user.create({
    data: {
      shopId: session.shopId,
      name,
      email,
      phone: phone || null,
      passwordHash: await hashPassword(password),
      role: role === "MANAGER" ? "MANAGER" : role === "OWNER" ? "OWNER" : "CASHIER",
    },
  });

  revalidatePath("/staff");
  return { ok: true };
}

export async function toggleStaffActive(userId: string): Promise<ActionResult> {
  const session = await requireRole(["OWNER", "MANAGER"]);
  const user = await prisma.user.findFirst({
    where: { id: userId, shopId: session.shopId },
  });
  if (!user) return { ok: false, error: "User not found." };
  if (user.id === session.userId) {
    return { ok: false, error: "Cannot disable yourself." };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { active: !user.active },
  });
  revalidatePath("/staff");
  return { ok: true };
}

export async function saveTaxSlab(formData: FormData): Promise<void> {
  await requireRole(["OWNER", "MANAGER"]);
  const session = await requireSession();

  const name = String(formData.get("name") || "").trim();
  const cgstPct = Number(formData.get("cgstPct") || 0);
  const sgstPct = Number(formData.get("sgstPct") || 0);
  if (!name) return;

  await prisma.taxSlab.create({
    data: {
      shopId: session.shopId,
      name,
      cgstPct,
      sgstPct,
      igstPct: 0,
    },
  });
  revalidatePath("/settings");
}
