"use server";

import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type BarcodeLookupResult = {
  ok: true;
  source: "shop" | "openfoodfacts" | "openbeautyfacts" | "upcitemdb" | "manual";
  alreadyInShop: boolean;
  existingProductId?: string;
  barcode: string;
  name: string;
  brand?: string;
  quantity?: string;
  unit?: string;
  mrp?: number;
  sellPrice?: number;
  hsn?: string;
  imageUrl?: string;
  note?: string;
} | {
  ok: false;
  error: string;
  barcode?: string;
};

function cleanBarcode(raw: string) {
  return raw.replace(/\D/g, "").trim();
}

function pickName(parts: Array<string | null | undefined>) {
  return parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}

async function fetchJson(url: string) {
  const res = await fetch(url, {
    headers: { "User-Agent": "eInventory/1.0 (kirana barcode lookup)" },
    next: { revalidate: 0 },
  });
  if (!res.ok) return null;
  return res.json();
}

async function lookupOpenFacts(barcode: string, kind: "food" | "beauty") {
  const host =
    kind === "food"
      ? "world.openfoodfacts.org"
      : "world.openbeautyfacts.org";
  const data = await fetchJson(
    `https://${host}/api/v2/product/${barcode}.json`,
  );
  if (!data || data.status !== 1 || !data.product) return null;
  const p = data.product;
  const name = pickName([
    p.product_name_en,
    p.product_name,
    p.generic_name,
    p.brands,
    p.quantity,
  ]);
  if (!name) return null;
  return {
    name,
    brand: p.brands || undefined,
    quantity: p.quantity || undefined,
    imageUrl: p.image_front_small_url || p.image_url || undefined,
    source: (kind === "food" ? "openfoodfacts" : "openbeautyfacts") as
      | "openfoodfacts"
      | "openbeautyfacts",
  };
}

async function lookupUpcItemDb(barcode: string) {
  const data = await fetchJson(
    `https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`,
  );
  const item = data?.items?.[0];
  if (!item) return null;
  const name = pickName([item.brand, item.title]);
  if (!name) return null;
  return {
    name,
    brand: item.brand || undefined,
    quantity: undefined as string | undefined,
    imageUrl: item.images?.[0] || undefined,
    source: "upcitemdb" as const,
  };
}

/** Small India-oriented fallback for barcodes we already verified. */
const LOCAL_CATALOG: Record<
  string,
  { name: string; mrp: number; hsn: string; unit: string }
> = {
  "8058664132553": {
    name: "Chicco Strawberry Toothpaste 12M-6Y 50g",
    mrp: 159,
    hsn: "3306",
    unit: "pcs",
  },
};

export async function lookupBarcode(
  rawBarcode: string,
): Promise<BarcodeLookupResult> {
  const session = await requireSession();
  const barcode = cleanBarcode(rawBarcode);
  if (barcode.length < 8) {
    return { ok: false, error: "Barcode looks too short. Scan or type again." };
  }

  const existing = await prisma.product.findFirst({
    where: { shopId: session.shopId, barcode },
  });
  if (existing) {
    return {
      ok: true,
      source: "shop",
      alreadyInShop: true,
      existingProductId: existing.id,
      barcode,
      name: existing.name,
      unit: existing.unit,
      mrp: existing.mrp ?? undefined,
      sellPrice: existing.sellPrice,
      hsn: existing.hsn ?? undefined,
      note: "This barcode is already in your shop inventory.",
    };
  }

  const local = LOCAL_CATALOG[barcode];
  if (local) {
    return {
      ok: true,
      source: "manual",
      alreadyInShop: false,
      barcode,
      name: local.name,
      unit: local.unit,
      mrp: local.mrp,
      sellPrice: local.mrp,
      hsn: local.hsn,
      note: "Details filled from known product catalog. Check MRP before saving.",
    };
  }

  try {
    const remote =
      (await lookupOpenFacts(barcode, "beauty")) ||
      (await lookupOpenFacts(barcode, "food")) ||
      (await lookupUpcItemDb(barcode));

    if (remote) {
      return {
        ok: true,
        source: remote.source,
        alreadyInShop: false,
        barcode,
        name: remote.name,
        brand: remote.brand,
        quantity: remote.quantity,
        unit: "pcs",
        imageUrl: remote.imageUrl,
        note: "Details found online. Confirm price/HSN before saving.",
      };
    }
  } catch {
    // network lookup failed — fall through
  }

  return {
    ok: true,
    source: "manual",
    alreadyInShop: false,
    barcode,
    name: "",
    unit: "pcs",
    note: "Barcode set. No online match — fill name and price manually.",
  };
}
