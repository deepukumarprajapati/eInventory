import { redirect } from "next/navigation";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  saveTaxSlab,
  updateShopSettings,
} from "@/lib/actions/shop";
import { Button, Card, Input, PageHeader } from "@/components/ui";

export default async function SettingsPage() {
  await requireRole(["OWNER", "MANAGER"]);
  const current = await getCurrentUser();
  if (!current) redirect("/login");

  const taxSlabs = await prisma.taxSlab.findMany({
    where: { shopId: current.shop.id },
    orderBy: { cgstPct: "asc" },
  });
  const loyalty = await prisma.loyaltyRule.findUnique({
    where: { shopId: current.shop.id },
  });

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <PageHeader title="Settings" subtitle="Shop profile, tax, invoice" />

      <Card>
        <form action={updateShopSettings} className="space-y-3">
          <Input label="Shop name" name="name" defaultValue={current.shop.name} required />
          <Input label="Phone" name="phone" defaultValue={current.shop.phone ?? ""} />
          <Input label="Address" name="address" defaultValue={current.shop.address ?? ""} />
          <Input label="GSTIN" name="gstin" defaultValue={current.shop.gstin ?? ""} />
          <Input label="UPI ID" name="upiId" defaultValue={current.shop.upiId ?? ""} />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Invoice prefix"
              name="invoicePrefix"
              defaultValue={current.shop.invoicePrefix}
            />
            <Input
              label="Low stock at"
              name="lowStockAt"
              type="number"
              defaultValue={current.shop.lowStockAt}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="taxInclusive"
              defaultChecked={current.shop.taxInclusive}
              className="size-4"
            />
            Prices include GST
          </label>
          <Button type="submit">Save settings</Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Tax slabs</h2>
        <ul className="mb-4 space-y-1 text-sm">
          {taxSlabs.map((t) => (
            <li key={t.id} className="flex justify-between">
              <span>{t.name}</span>
              <span className="text-[var(--muted)]">
                CGST {t.cgstPct}% + SGST {t.sgstPct}%
              </span>
            </li>
          ))}
        </ul>
        <form action={saveTaxSlab} className="grid grid-cols-3 gap-2">
          <Input label="Name" name="name" placeholder="28%" required />
          <Input label="CGST %" name="cgstPct" type="number" step="0.01" defaultValue={14} />
          <Input label="SGST %" name="sgstPct" type="number" step="0.01" defaultValue={14} />
          <Button type="submit" className="col-span-3" variant="secondary">
            Add slab
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-1 text-sm font-semibold">Loyalty (Phase 2)</h2>
        <p className="text-sm text-[var(--muted)]">
          Rules are stored and ready. Min redeem points:{" "}
          <strong>{loyalty?.minRedeemPoints ?? 100}</strong>. Earn/redeem UI
          unlocks after Phase 1 pilot.
        </p>
      </Card>
    </div>
  );
}
