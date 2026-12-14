import { getCurrentUser, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";
import { StaffManager } from "@/components/staff-manager";
import { redirect } from "next/navigation";

export default async function StaffPage() {
  await requireRole(["OWNER", "MANAGER"]);
  const current = await getCurrentUser();
  if (!current) redirect("/login");

  const staff = await prisma.user.findMany({
    where: { shopId: current.shop.id },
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

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader
        title="Staff"
        subtitle="Each cashier has their own bill history"
      />
      <StaffManager initial={staff} />
    </div>
  );
}
