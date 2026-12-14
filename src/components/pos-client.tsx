"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createBill } from "@/lib/actions/billing";
import { formatINR, round2 } from "@/lib/money";
import { Button, Card, Input } from "@/components/ui";

export type PosProduct = {
  id: string;
  name: string;
  barcode: string | null;
  sellPrice: number;
  stockQty: number;
  unit: string;
};

type Line = {
  productId: string;
  name: string;
  qty: number;
  unitPrice: number;
  unit: string;
};

export function PosClient({
  products,
  taxInclusive,
}: {
  products: PosProduct[];
  taxInclusive: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [paymentMode, setPaymentMode] = useState<"CASH" | "UPI" | "CARD" | "MIXED">(
    "CASH",
  );
  const [paidCash, setPaidCash] = useState("");
  const [paidUpi, setPaidUpi] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [lastShare, setLastShare] = useState<{
    token: string;
    phone?: string;
  } | null>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.barcode && p.barcode.includes(q)),
      )
      .slice(0, 12);
  }, [products, query]);

  function addProduct(p: PosProduct) {
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === p.id);
      if (existing) {
        return prev.map((l) =>
          l.productId === p.id ? { ...l, qty: round2(l.qty + 1) } : l,
        );
      }
      return [
        ...prev,
        {
          productId: p.id,
          name: p.name,
          qty: 1,
          unitPrice: p.sellPrice,
          unit: p.unit,
        },
      ];
    });
    setQuery("");
  }

  function tryAddByBarcode() {
    const code = query.trim();
    if (!code) return;
    const exact = products.find((p) => p.barcode === code);
    if (exact) {
      addProduct(exact);
      return;
    }
    if (matches.length === 1) addProduct(matches[0]);
  }

  const subtotal = round2(lines.reduce((s, l) => s + l.unitPrice * l.qty, 0));

  function setQty(productId: string, qty: number) {
    if (qty <= 0) {
      setLines((prev) => prev.filter((l) => l.productId !== productId));
      return;
    }
    setLines((prev) =>
      prev.map((l) => (l.productId === productId ? { ...l, qty } : l)),
    );
  }

  function charge() {
    setError(null);
    setLastShare(null);
    startTransition(async () => {
      const res = await createBill({
        lines: lines.map((l) => ({
          productId: l.productId,
          qty: l.qty,
          unitPrice: l.unitPrice,
        })),
        customerPhone: customerPhone || undefined,
        customerName: customerName || undefined,
        paymentMode,
        paidCash:
          paymentMode === "MIXED"
            ? Number(paidCash || 0)
            : paymentMode === "CASH"
              ? subtotal
              : 0,
        paidUpi:
          paymentMode === "MIXED"
            ? Number(paidUpi || 0)
            : paymentMode === "UPI"
              ? subtotal
              : 0,
        paidCard: paymentMode === "CARD" ? subtotal : 0,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      setLines([]);
      setCustomerPhone("");
      setCustomerName("");
      setPaidCash("");
      setPaidUpi("");
      if (res.publicToken) {
        setLastShare({ token: res.publicToken, phone: customerPhone || undefined });
      }
      router.refresh();
    });
  }

  const invoiceUrl =
    typeof window !== "undefined" && lastShare
      ? `${window.location.origin}/invoice/${lastShare.token}`
      : lastShare
        ? `/invoice/${lastShare.token}`
        : "";

  const waText = lastShare
    ? encodeURIComponent(
        `Thank you for shopping with us.\nInvoice: ${typeof window !== "undefined" ? window.location.origin : ""}/invoice/${lastShare.token}`,
      )
    : "";

  return (
    <div className="space-y-4 pb-28 md:pb-4">
      <Card className="space-y-3">
        <Input
          label="Scan barcode or search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              tryAddByBarcode();
            }
          }}
          placeholder="Scan / type and Enter"
          autoFocus
        />
        {query ? (
          <ul className="max-h-40 overflow-auto rounded-lg border border-[var(--border)]">
            {matches.length === 0 ? (
              <li className="px-3 py-2 text-sm text-[var(--muted)]">
                No match
              </li>
            ) : (
              matches.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => addProduct(p)}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-[var(--hover)]"
                  >
                    <span>
                      {p.name}
                      <span className="ml-2 text-xs text-[var(--muted)]">
                        {p.barcode}
                      </span>
                    </span>
                    <span>{formatINR(p.sellPrice)}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        ) : null}
      </Card>

      <Card>
        <h2 className="mb-2 text-sm font-semibold">
          Cart ({lines.length}) · prices {taxInclusive ? "incl." : "excl."} tax
        </h2>
        {lines.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">Scan items to start</p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {lines.map((l) => (
              <li
                key={l.productId}
                className="flex items-center justify-between gap-2 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{l.name}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {formatINR(l.unitPrice)} / {l.unit}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className="size-8 rounded-md border border-[var(--border)]"
                    onClick={() => setQty(l.productId, round2(l.qty - 1))}
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm">{l.qty}</span>
                  <button
                    type="button"
                    className="size-8 rounded-md border border-[var(--border)]"
                    onClick={() => setQty(l.productId, round2(l.qty + 1))}
                  >
                    +
                  </button>
                </div>
                <p className="w-20 text-right text-sm font-medium">
                  {formatINR(l.unitPrice * l.qty)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Customer phone"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="98765xxxxx"
          />
          <Input
            label="Name (optional)"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(["CASH", "UPI", "CARD", "MIXED"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setPaymentMode(m)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                paymentMode === m
                  ? "bg-[var(--accent)] text-white"
                  : "border border-[var(--border)]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        {paymentMode === "MIXED" ? (
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Cash ₹"
              value={paidCash}
              onChange={(e) => setPaidCash(e.target.value)}
              type="number"
            />
            <Input
              label="UPI ₹"
              value={paidUpi}
              onChange={(e) => setPaidUpi(e.target.value)}
              type="number"
            />
          </div>
        ) : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {lastShare ? (
          <div className="rounded-lg bg-[var(--accent-soft)] p-3 text-sm">
            <p className="font-medium text-[var(--accent)]">Bill saved</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <a
                href={`/invoice/${lastShare.token}`}
                target="_blank"
                className="rounded-md border border-[var(--border)] bg-white px-3 py-1.5 text-xs"
              >
                Open invoice
              </a>
              <a
                href={`https://wa.me/${lastShare.phone ? `91${lastShare.phone.replace(/\D/g, "").slice(-10)}` : ""}?text=${waText}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs text-white"
              >
                WhatsApp share
              </a>
            </div>
            {invoiceUrl ? (
              <p className="mt-2 break-all text-xs text-[var(--muted)]">
                {invoiceUrl}
              </p>
            ) : null}
          </div>
        ) : null}
      </Card>

      <div className="fixed inset-x-0 bottom-14 z-40 border-t border-[var(--border)] bg-[var(--surface)] p-3 md:static md:rounded-xl md:border">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[var(--muted)]">
              {lines.reduce((s, l) => s + l.qty, 0)} items
            </p>
            <p className="text-xl font-semibold">{formatINR(subtotal)}</p>
          </div>
          <Button
            className="min-w-32"
            disabled={pending || lines.length === 0}
            onClick={charge}
          >
            {pending ? "Saving…" : "Charge"}
          </Button>
        </div>
      </div>
    </div>
  );
}
