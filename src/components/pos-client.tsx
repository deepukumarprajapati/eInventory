"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { createBill } from "@/lib/actions/billing";
import { formatINR, round2 } from "@/lib/money";
import { Button, Card, Input } from "@/components/ui";
import { BarcodeScannerModal } from "@/components/barcode-scanner";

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
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanMiss, setScanMiss] = useState<string | null>(null);
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [paymentMode, setPaymentMode] = useState<
    "CASH" | "UPI" | "CARD" | "MIXED"
  >("CASH");
  const [paidCash, setPaidCash] = useState("");
  const [paidUpi, setPaidUpi] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [lastShare, setLastShare] = useState<{
    token: string;
    phone?: string;
  } | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.barcode && p.barcode.includes(q)),
      )
      .slice(0, 10);
  }, [products, query]);

  const quickAdds = useMemo(
    () =>
      [...products]
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, 8),
    [products],
  );

  const addProduct = useCallback((p: PosProduct, silent = false) => {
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
    setFlashId(p.id);
    setTimeout(() => setFlashId(null), 700);
    setQuery("");
    setScanMiss(null);
    if (!silent) setToast(`Added · ${p.name}`);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const resolveCode = useCallback(
    (code: string) => {
      const trimmed = code.trim();
      if (!trimmed) return;
      const exact = products.find((p) => p.barcode === trimmed);
      if (exact) {
        addProduct(exact);
        return;
      }
      const partial = products.filter(
        (p) =>
          p.barcode?.includes(trimmed) ||
          p.name.toLowerCase().includes(trimmed.toLowerCase()),
      );
      if (partial.length === 1) {
        addProduct(partial[0]);
        return;
      }
      setQuery(trimmed);
      setScanMiss(
        partial.length === 0
          ? `No product for “${trimmed}”. Add it under Stock first.`
          : "Several matches — tap one below.",
      );
    },
    [addProduct, products],
  );

  function tryAddByBarcode() {
    resolveCode(query);
  }

  const itemCount = lines.reduce((s, l) => s + l.qty, 0);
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
        setLastShare({
          token: res.publicToken,
          phone: customerPhone || undefined,
        });
      }
      setToast("Bill saved");
      router.refresh();
      inputRef.current?.focus();
    });
  }

  const waText = lastShare
    ? encodeURIComponent(
        `Thank you for shopping with us.\nInvoice: ${typeof window !== "undefined" ? window.location.origin : ""}/invoice/${lastShare.token}`,
      )
    : "";

  return (
    <div className="soft-rise space-y-4 pb-28 md:pb-6">
      <BarcodeScannerModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onScan={resolveCode}
      />

      {toast ? (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-[var(--accent-deep)] px-4 py-2 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="border-b border-[var(--border)] bg-[var(--accent-soft)]/60 px-4 py-3">
          <p className="text-sm font-semibold text-[var(--accent-deep)]">
            How to add items
          </p>
          <ol className="mt-1 space-y-0.5 text-xs text-[var(--muted)]">
            <li>1. Tap <strong>Scan with camera</strong> or keep cursor in the box</li>
            <li>2. USB barcode gun: scan product — it types code + Enter</li>
            <li>3. Or type name / barcode and tap a result</li>
          </ol>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex gap-2">
            <Button
              type="button"
              className="min-h-12 flex-1 text-base"
              onClick={() => setScanOpen(true)}
            >
              Scan with camera
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="min-h-12 px-4"
              onClick={() => {
                setQuery("");
                setScanMiss(null);
                inputRef.current?.focus();
              }}
            >
              Focus box
            </Button>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--muted)]">
              Barcode / search (USB scanner ready when focused)
            </span>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setScanMiss(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  tryAddByBarcode();
                }
              }}
              placeholder="Scan barcode or type product name…"
              className="w-full rounded-xl border-2 border-[var(--accent)]/35 bg-[var(--bg)] px-4 py-3.5 text-base outline-none ring-[var(--accent-soft)] focus:border-[var(--accent)] focus:ring-4"
              autoComplete="off"
              inputMode="search"
            />
          </label>

          {scanMiss ? (
            <p className="rounded-lg bg-[var(--warn-soft)] px-3 py-2 text-sm text-[var(--warn)]">
              {scanMiss}
            </p>
          ) : null}

          {query ? (
            <ul className="max-h-52 overflow-auto rounded-xl border border-[var(--border)]">
              {matches.length === 0 ? (
                <li className="px-3 py-3 text-sm text-[var(--muted)]">
                  No match — check barcode on Stock page
                </li>
              ) : (
                matches.map((p) => (
                  <li key={p.id} className="border-b border-[var(--border)] last:border-0">
                    <button
                      type="button"
                      onClick={() => addProduct(p)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left hover:bg-[var(--hover)]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {p.name}
                        </span>
                        <span className="text-xs text-[var(--muted)]">
                          {p.barcode || "No barcode"} · stock {p.stockQty}{" "}
                          {p.unit}
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold">
                        {formatINR(p.sellPrice)}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          ) : (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                Tap to add quickly
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {quickAdds.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addProduct(p)}
                    className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-left hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                  >
                    <span className="block max-w-36 truncate text-sm font-medium">
                      {p.name}
                    </span>
                    <span className="text-xs text-[var(--muted)]">
                      {formatINR(p.sellPrice)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <div>
            <h2 className="font-semibold">Cart</h2>
            <p className="text-xs text-[var(--muted)]">
              {itemCount} item{itemCount === 1 ? "" : "s"} · prices{" "}
              {taxInclusive ? "include" : "exclude"} GST
            </p>
          </div>
          {lines.length > 0 ? (
            <button
              type="button"
              className="text-xs font-medium text-[var(--danger)]"
              onClick={() => setLines([])}
            >
              Clear cart
            </button>
          ) : null}
        </div>

        {lines.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-base font-medium">Cart is empty</p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Use camera scan, USB gun, or tap a quick product above
            </p>
          </div>
        ) : (
          <ul>
            {lines.map((l) => (
              <li
                key={l.productId}
                className={`flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3 last:border-0 ${
                  flashId === l.productId ? "pos-line-flash" : ""
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{l.name}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {formatINR(l.unitPrice)} / {l.unit}
                  </p>
                </div>
                <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] p-0.5">
                  <button
                    type="button"
                    className="flex size-9 items-center justify-center rounded-full text-lg hover:bg-[var(--hover)]"
                    onClick={() => setQty(l.productId, round2(l.qty - 1))}
                    aria-label="Decrease"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-semibold">
                    {l.qty}
                  </span>
                  <button
                    type="button"
                    className="flex size-9 items-center justify-center rounded-full text-lg hover:bg-[var(--hover)]"
                    onClick={() => setQty(l.productId, round2(l.qty + 1))}
                    aria-label="Increase"
                  >
                    +
                  </button>
                </div>
                <p className="w-22 text-right font-semibold">
                  {formatINR(l.unitPrice * l.qty)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Card className="space-y-3 rounded-2xl">
        <p className="text-sm font-semibold">Customer & payment</p>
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
        <div className="grid grid-cols-4 gap-2">
          {(["CASH", "UPI", "CARD", "MIXED"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setPaymentMode(m)}
              className={`rounded-xl px-2 py-2.5 text-xs font-semibold ${
                paymentMode === m
                  ? "bg-[var(--accent)] text-white"
                  : "border border-[var(--border)] bg-[var(--bg)]"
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
        {error ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        {lastShare ? (
          <div className="rounded-xl bg-[var(--accent-soft)] p-3 text-sm">
            <p className="font-semibold text-[var(--accent-deep)]">Bill saved</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <a
                href={`/invoice/${lastShare.token}`}
                target="_blank"
                className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-xs font-medium"
              >
                Open invoice
              </a>
              <a
                href={`https://wa.me/${lastShare.phone ? `91${lastShare.phone.replace(/\D/g, "").slice(-10)}` : ""}?text=${waText}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-medium text-white"
              >
                WhatsApp share
              </a>
            </div>
          </div>
        ) : null}
      </Card>

      <div className="fixed inset-x-0 bottom-14 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 p-3 backdrop-blur md:static md:rounded-2xl md:border md:bg-[var(--surface)] md:backdrop-blur-none">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[var(--muted)]">{itemCount} in cart</p>
            <p className="text-2xl font-semibold tracking-tight">
              {formatINR(subtotal)}
            </p>
          </div>
          <Button
            className="min-h-12 min-w-36 text-base"
            disabled={pending || lines.length === 0}
            onClick={charge}
          >
            {pending ? "Saving…" : "Charge bill"}
          </Button>
        </div>
      </div>
    </div>
  );
}
