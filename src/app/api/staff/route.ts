import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "CASHIER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const staff = await prisma.user.findMany({
    where: { shopId: session.shopId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      phone: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(staff);
}
