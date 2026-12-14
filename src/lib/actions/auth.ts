"use server";

import { prisma } from "@/lib/prisma";
import { hashPassword, slugify, verifyPassword } from "@/lib/auth";
import {
  clearSessionCookie,
  setSessionCookie,
} from "@/lib/session";
import { redirect } from "next/navigation";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function registerShop(formData: FormData): Promise<ActionResult> {
  const shopName = String(formData.get("shopName") || "").trim();
  const ownerName = String(formData.get("ownerName") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const phone = String(formData.get("phone") || "").trim();
  const password = String(formData.get("password") || "");

  if (!shopName || !ownerName || !email || password.length < 6) {
    return {
      ok: false,
      error: "Fill all fields. Password must be at least 6 characters.",
    };
  }

  const existing = await prisma.user.findFirst({ where: { email } });
  if (existing) {
    return { ok: false, error: "Email already registered." };
  }

  let slug = slugify(shopName) || "shop";
  const slugTaken = await prisma.shop.findUnique({ where: { slug } });
  if (slugTaken) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const passwordHash = await hashPassword(password);

  const shop = await prisma.shop.create({
    data: {
      name: shopName,
      slug,
      phone: phone || null,
      users: {
        create: {
          name: ownerName,
          email,
          phone: phone || null,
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
    },
    include: { users: true },
  });

  const owner = shop.users[0];
  await setSessionCookie({
    userId: owner.id,
    shopId: shop.id,
    role: owner.role,
    name: owner.name,
    email: owner.email,
  });

  redirect("/onboarding");
}

export async function loginUser(formData: FormData): Promise<ActionResult> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!email || !password) {
    return { ok: false, error: "Email and password required." };
  }

  const user = await prisma.user.findFirst({
    where: { email, active: true },
  });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { ok: false, error: "Invalid email or password." };
  }

  await setSessionCookie({
    userId: user.id,
    shopId: user.shopId,
    role: user.role,
    name: user.name,
    email: user.email,
  });

  const shop = await prisma.shop.findUnique({ where: { id: user.shopId } });
  redirect(shop?.onboarded ? "/dashboard" : "/onboarding");
}

export async function logoutUser() {
  await clearSessionCookie();
  redirect("/login");
}
