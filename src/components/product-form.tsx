"use client";

import { useState, useTransition } from "react";
import { upsertProduct } from "@/lib/actions/products";
import { Button, Card, Input, Select } from "@/components/ui";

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
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [barcode, setBarcode] = useState(product?.barcode ?? "");

  return (
    <Card>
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
        <Input
          label="Name"
          name="name"
          required
          defaultValue={product?.name}
          placeholder="Amul Milk 500ml"
        />
        <Input
          label="Barcode"
          name="barcode"
          value={barcode}
          onChange={(e) => setBarcode(e.target.value)}
          placeholder="Scan or type"
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Sell price (₹)"
            name="sellPrice"
            type="number"
            step="0.01"
            min="0.01"
            required
            defaultValue={product?.sellPrice}
          />
          <Input
            label="MRP (₹)"
            name="mrp"
            type="number"
            step="0.01"
            min="0"
            defaultValue={product?.mrp ?? undefined}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Cost (₹)"
            name="costPrice"
            type="number"
            step="0.01"
            min="0"
            defaultValue={product?.costPrice ?? undefined}
          />
          <Input
            label="Stock qty"
            name="stockQty"
            type="number"
            step="0.001"
            defaultValue={product?.stockQty ?? 0}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Unit"
            name="unit"
            defaultValue={product?.unit ?? "pcs"}
            placeholder="pcs / kg / ltr"
          />
          <Input
            label="HSN"
            name="hsn"
            defaultValue={product?.hsn ?? undefined}
          />
        </div>
        <Select
          label="Tax slab"
          name="taxSlabId"
          defaultValue={product?.taxSlabId ?? ""}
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
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Saving…" : product ? "Update product" : "Save product"}
        </Button>
      </form>
    </Card>
  );
}
