import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";

export default async function PublicInvoicePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const bill = await prisma.bill.findUnique({
    where: { publicToken: token },
    include: {
      items: true,
      shop: true,
      customer: true,
    },
  });
  if (!bill) notFound();

  return (
    <main className="mx-auto min-h-full max-w-md bg-white px-5 py-8 text-[var(--foreground)] print:p-0">
      <div className="text-center">
        <h1
          className="text-2xl font-semibold"
          style={{ fontFamily: "var(--font-fraunces), serif" }}
        >
          {bill.shop.name}
        </h1>
        {bill.shop.address ? (
          <p className="mt-1 text-xs text-[var(--muted)]">{bill.shop.address}</p>
        ) : null}
        {bill.shop.gstin ? (
          <p className="text-xs text-[var(--muted)]">GSTIN: {bill.shop.gstin}</p>
        ) : null}
        {bill.shop.phone ? (
          <p className="text-xs text-[var(--muted)]">Ph: {bill.shop.phone}</p>
        ) : null}
      </div>

      <div className="mt-6 flex justify-between text-sm">
        <div>
          <p className="font-medium">{bill.billNo}</p>
          <p className="text-xs text-[var(--muted)]">
            {bill.billedAt.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="text-right text-xs text-[var(--muted)]">
          {bill.status === "VOID" ? (
            <p className="font-medium text-red-600">VOID</p>
          ) : (
            <p>Tax invoice</p>
          )}
          {bill.customer ? <p>{bill.customer.phone}</p> : null}
        </div>
      </div>

      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="border-b border-[var(--border)] text-left text-xs text-[var(--muted)]">
            <th className="py-2">Item</th>
            <th className="py-2 text-right">Qty</th>
            <th className="py-2 text-right">Amt</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((item) => (
            <tr key={item.id} className="border-b border-[var(--border)]">
              <td className="py-2">
                {item.name}
                {item.hsn ? (
                  <span className="block text-[10px] text-[var(--muted)]">
                    HSN {item.hsn}
                  </span>
                ) : null}
              </td>
              <td className="py-2 text-right">{item.qty}</td>
              <td className="py-2 text-right">{formatINR(item.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between">
          <span>Taxable</span>
          <span>{formatINR(bill.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>GST</span>
          <span>{formatINR(bill.taxTotal)}</span>
        </div>
        <div className="flex justify-between text-base font-semibold">
          <span>Grand total</span>
          <span>{formatINR(bill.grandTotal)}</span>
        </div>
        <div className="flex justify-between text-xs text-[var(--muted)]">
          <span>Payment</span>
          <span>{bill.paymentMode}</span>
        </div>
      </div>

      {bill.shop.upiId ? (
        <p className="mt-6 text-center text-xs text-[var(--muted)]">
          UPI: {bill.shop.upiId}
        </p>
      ) : null}
      <p className="mt-2 text-center text-[10px] text-[var(--muted)]">
        Powered by eInventory
      </p>
    </main>
  );
}
