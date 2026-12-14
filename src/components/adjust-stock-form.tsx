"use client";

import { useState, useTransition } from "react";
import { adjustStock } from "@/lib/actions/products";
import { Button, Card, Input, Select } from "@/components/ui";

export function AdjustStockForm({ productId }: { productId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <Card>
      <h2 className="mb-3 text-sm font-semibold">Adjust stock</h2>
      <form
        action={(fd) => {
          setError(null);
          setOk(false);
          startTransition(async () => {
            const res = await adjustStock(fd);
            if (!res.ok) setError(res.error);
            else setOk(true);
          });
        }}
        className="space-y-3"
      >
        <input type="hidden" name="productId" value={productId} />
        <Select label="Mode" name="mode" defaultValue="add">
          <option value="add">Add</option>
          <option value="remove">Remove</option>
          <option value="set">Set exact qty</option>
        </Select>
        <Input label="Quantity" name="qty" type="number" step="0.001" min="0.001" required />
        <Input label="Note" name="note" placeholder="Purchase / damage / count" />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {ok ? <p className="text-sm text-[var(--accent)]">Stock updated</p> : null}
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Update stock"}
        </Button>
      </form>
    </Card>
  );
}
