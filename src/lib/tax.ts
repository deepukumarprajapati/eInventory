import { round2 } from "./money";

export type TaxBreakdown = {
  taxable: number;
  cgstAmt: number;
  sgstAmt: number;
  taxAmt: number;
  lineTotal: number;
  unitNet: number;
};

/** Split GST for a line. taxInclusive: sell price already includes tax. */
export function calcLineTax(opts: {
  unitPrice: number;
  qty: number;
  cgstPct: number;
  sgstPct: number;
  taxInclusive: boolean;
}): TaxBreakdown {
  const { unitPrice, qty, cgstPct, sgstPct, taxInclusive } = opts;
  const totalPct = cgstPct + sgstPct;
  const gross = round2(unitPrice * qty);

  if (totalPct <= 0) {
    return {
      taxable: gross,
      cgstAmt: 0,
      sgstAmt: 0,
      taxAmt: 0,
      lineTotal: gross,
      unitNet: unitPrice,
    };
  }

  if (taxInclusive) {
    const taxable = round2(gross / (1 + totalPct / 100));
    const taxAmt = round2(gross - taxable);
    const cgstAmt = round2(taxAmt * (cgstPct / totalPct));
    const sgstAmt = round2(taxAmt - cgstAmt);
    return {
      taxable,
      cgstAmt,
      sgstAmt,
      taxAmt,
      lineTotal: gross,
      unitNet: round2(unitPrice / (1 + totalPct / 100)),
    };
  }

  const taxable = gross;
  const cgstAmt = round2(taxable * (cgstPct / 100));
  const sgstAmt = round2(taxable * (sgstPct / 100));
  const taxAmt = round2(cgstAmt + sgstAmt);
  return {
    taxable,
    cgstAmt,
    sgstAmt,
    taxAmt,
    lineTotal: round2(taxable + taxAmt),
    unitNet: unitPrice,
  };
}
