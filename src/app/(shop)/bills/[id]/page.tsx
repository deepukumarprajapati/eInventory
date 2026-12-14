import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { PageHeader } from "@/components/ui";
import { VoidBillButton } from "@/components/void-bill-button";

export default async function BillDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const { id } = await params;

  const bill = await prisma.bill.findFirst({
    where: { id, shopId: current.shop.id },
    include: {
      items: true,
      payments: true,
      user: true,
      customer: true,
      shop: true,
    },
  });
  if (!bill) notFound();

  const waPhone = bill.customer?.phone
    ? `91${bill.customer.phone.replace(/\D/g, "").slice(-10)}`
    : "";
  const waText = encodeURIComponent(
    `Invoice ${bill.billNo}: open /invoice/${bill.publicToken}`,
  );

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <PageHeader
        title={bill.billNo}
        subtitle={`${bill.billedAt.toLocaleString("en-IN")} · ${bill.user.name}`}
      />

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        {bill.status === "VOID" ? (
          <p className="mb-2 text-sm font-medium text-red-600">
            VOID — {bill.voidReason}
          </p>
        ) : null}
        {bill.customer ? (
          <p className="mb-3 text-sm text-[var(--muted)]">
            Customer: {bill.customer.name || "—"} · {bill.customer.phone}
          </p>
        ) : null}
        <ul className="divide-y divide-[var(--border)] text-sm">
          {bill.items.map((item) => (
            <li key={item.id} className="flex justify-between py-2">
              <span>
                {item.name} × {item.qty}
              </span>
              <span>{formatINR(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 space-y-1 border-t border-[var(--border)] pt-3 text-sm">
          <div className="flex justify-between">
            <span>Taxable</span>
            <span>{formatINR(bill.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Tax</span>
            <span>{formatINR(bill.taxTotal)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span>{formatINR(bill.grandTotal)}</span>
          </div>
          <div className="flex justify-between text-[var(--muted)]">
            <span>Paid</span>
            <span>
              Cash {formatINR(bill.paidCash)} · UPI {formatINR(bill.paidUpi)}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/invoice/${bill.publicToken}`}
          target="_blank"
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
        >
          Open invoice
        </Link>
        <a
          href={`https://wa.me/${waPhone}?text=${waText}`}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm text-white"
        >
          WhatsApp
        </a>
        {bill.status === "COMPLETED" &&
        current.session.role !== "CASHIER" ? (
          <VoidBillButton billId={bill.id} />
        ) : null}
      </div>
    </div>
  );
}
