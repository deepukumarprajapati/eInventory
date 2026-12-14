import { hash, compare } from "bcryptjs";
import { redirect } from "next/navigation";
import type { UserRole } from "@prisma/client";
import { prisma } from "./prisma";
import {
  clearSessionCookie,
  getSession,
  type SessionPayload,
} from "./session";

export async function hashPassword(password: string) {
  return hash(password, 10);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return compare(password, passwordHash);
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
}

/** Drop cookie when JWT is valid but user/shop no longer exists (e.g. DB reset). */
async function invalidateStaleSession() {
  await clearSessionCookie();
}

export async function requireSession(): Promise<SessionPayload> {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  return current.session;
}

export async function requireRole(roles: UserRole[]) {
  const session = await requireSession();
  if (!roles.includes(session.role)) {
    redirect("/dashboard");
  }
  return session;
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findFirst({
    where: { id: session.userId, active: true },
    include: { shop: true },
  });
  if (!user) {
    await invalidateStaleSession();
    return null;
  }
  return { session, user, shop: user.shop };
}
