"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { upsertProduct } from "@/lib/actions/products";
import { lookupBarcode } from "@/lib/actions/barcode-lookup";
import { Button, Card, Input, Select } from "@/components/ui";
import { BarcodeScannerModal } from "@/components/barcode-scanner";

type TaxSlab = { id: string; name: string };

type ProductFormProps = {
  taxSlabs: TaxSlab[];
  product?: {
    id: string;
    name: string;
    barcode: string | null;
    unit: string;
    sellPrice: number;
    mrp: number | null;
    costPrice: number | null;
    stockQty: number;
    hsn: string | null;
    taxSlabId: string | null;
    active: boolean;
  };
};

export function ProductForm({ taxSlabs, product }: ProductFormProps) {
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [lookingUp, startLookup] = useTransition();
  const [scanOpen, setScanOpen] = useState(false);
  const [existingId, setExistingId] = useState<string | null>(null);

  const [barcode, setBarcode] = useState(product?.barcode ?? "");
  const [name, setName] = useState(product?.name ?? "");
  const [sellPrice, setSellPrice] = useState(
    product?.sellPrice != null ? String(product.sellPrice) : "",
  );
  const [mrp, setMrp] = useState(
    product?.mrp != null ? String(product.mrp) : "",
  );
  const [costPrice, setCostPrice] = useState(
    product?.costPrice != null ? String(product.costPrice) : "",
  );
  const [stockQty, setStockQty] = useState(
    product?.stockQty != null ? String(product.stockQty) : "0",
  );
  const [unit, setUnit] = useState(product?.unit ?? "pcs");
  const [hsn, setHsn] = useState(product?.hsn ?? "");
  const [taxSlabId, setTaxSlabId] = useState(product?.taxSlabId ?? "");

  function applyLookup(code: string) {
    const cleaned = code.trim();
    setError(null);
    setExistingId(null);
    // Show barcode instantly so user knows scan worked; lookup fills the rest.
    setBarcode(cleaned);
    setInfo(`Scanned ${cleaned}. Fetching product details…`);

    startLookup(async () => {
      const res = await lookupBarcode(cleaned);
      if (!res.ok) {
        setError(res.error);
        setInfo(null);
        return;
      }

      setBarcode(res.barcode);
      if (res.name) setName(res.name);
      if (res.unit) setUnit(res.unit);
      if (res.hsn) setHsn(res.hsn);
      if (res.mrp != null) setMrp(String(res.mrp));
      if (res.sellPrice != null) {
        setSellPrice(String(res.sellPrice));
      } else if (res.mrp != null) {
        setSellPrice((prev) => prev || String(res.mrp));
      }

      if (res.alreadyInShop && res.existingProductId) {
        setExistingId(res.existingProductId);
        setInfo(res.note ?? "Already in inventory.");
      } else if (res.note) {
        setInfo(res.note);
      } else {
        setInfo("Details filled from barcode. Check prices, then save.");
      }

      barcodeInputRef.current?.blur();
    });
  }

  return (
    <>
      <BarcodeScannerModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onScan={(code) => applyLookup(code)}
      />

      <Card className="space-y-4">
        {!product ? (
          <div className="rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)]/50 p-3">
            <p className="text-sm font-semibold text-[var(--accent-deep)]">
              Add by barcode
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Scan or type a barcode — we fill name and details when found. You
              can still edit everything before saving.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                className="min-h-11"
                onClick={() => setScanOpen(true)}
                disabled={lookingUp}
              >
                Scan with camera
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="min-h-11"
                disabled={lookingUp || barcode.trim().length < 8}
                onClick={() => applyLookup(barcode)}
              >
                {lookingUp ? "Looking up…" : "Find by barcode"}
              </Button>
            </div>
            {lookingUp ? (
              <p className="mt-2 text-xs font-medium text-[var(--accent-deep)]">
                Lookup in progress — you can put the product down.
              </p>
            ) : null}
          </div>
        ) : null}

        <form
          action={(fd) => {
            setError(null);
            startTransition(async () => {
              const res = await upsertProduct(fd);
              if (res && !res.ok) setError(res.error);
            });
          }}
          className="space-y-3"
        >
          {product ? <input type="hidden" name="id" value={product.id} /> : null}

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--muted)]">
              Barcode
            </span>
            <div className="flex gap-2">
              <input
                ref={barcodeInputRef}
                name="barcode"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (!product) applyLookup(barcode);
                  }
                }}
                placeholder="Scan gun or type, then Enter"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
                autoComplete="off"
              />
              {!product ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setScanOpen(true)}
                >
                  Scan
                </Button>
              ) : null}
            </div>
          </label>

          {info ? (
            <p className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-sm text-[var(--accent-deep)]">
              {info}
              {existingId ? (
                <>
                  {" "}
                  <Link
                    href={`/products/${existingId}`}
                    className="font-semibold underline"
                  >
                    Open existing product
                  </Link>
                </>
              ) : null}
            </p>
          ) : null}

          <Input
            label="Name"
            name="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Amul Milk 500ml"
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Sell price (₹)"
              name="sellPrice"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={sellPrice}
              onChange={(e) => setSellPrice(e.target.value)}
            />
            <Input
              label="MRP (₹)"
              name="mrp"
              type="number"
              step="0.01"
              min="0"
              value={mrp}
              onChange={(e) => setMrp(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Cost (₹)"
              name="costPrice"
              type="number"
              step="0.01"
              min="0"
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
            />
            <Input
              label="Stock qty"
              name="stockQty"
              type="number"
              step="0.001"
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Unit"
              name="unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="pcs / kg / ltr"
            />
            <Input
              label="HSN"
              name="hsn"
              value={hsn}
              onChange={(e) => setHsn(e.target.value)}
            />
          </div>
          <Select
            label="Tax slab"
            name="taxSlabId"
            value={taxSlabId}
            onChange={(e) => setTaxSlabId(e.target.value)}
          >
            <option value="">0% / none</option>
            {taxSlabs.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="active"
              defaultChecked={product?.active ?? true}
              className="size-4"
            />
            Active (sellable)
          </label>
          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="w-full" disabled={pending || lookingUp}>
            {pending ? "Saving…" : product ? "Update product" : "Save product"}
          </Button>
        </form>
      </Card>
    </>
  );
}
