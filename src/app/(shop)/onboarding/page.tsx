import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { completeOnboarding } from "@/lib/actions/shop";
import { Button, Card, Input, PageHeader } from "@/components/ui";

export default async function OnboardingPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  if (current.shop.onboarded) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader
        title="Finish shop setup"
        subtitle="GSTIN and UPI help invoices and collections look professional."
      />
      <Card>
        <form action={completeOnboarding} className="space-y-3">
          <Input
            label="Address"
            name="address"
            defaultValue={current.shop.address ?? ""}
            placeholder="Shop address"
          />
          <Input
            label="GSTIN (optional)"
            name="gstin"
            defaultValue={current.shop.gstin ?? ""}
            placeholder="22AAAAA0000A1Z5"
          />
          <Input
            label="UPI ID"
            name="upiId"
            defaultValue={current.shop.upiId ?? ""}
            placeholder="shop@upi"
          />
          <Input
            label="Invoice prefix"
            name="invoicePrefix"
            defaultValue={current.shop.invoicePrefix}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="taxInclusive"
              defaultChecked={current.shop.taxInclusive}
              className="size-4 rounded border-[var(--border)]"
            />
            Selling prices include GST (MRP-style)
          </label>
          <Button type="submit" className="w-full">
            Go to dashboard
          </Button>
        </form>
      </Card>
    </div>
  );
}
