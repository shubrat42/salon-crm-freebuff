import { round2 } from "@/lib/money";

export interface BillLine {
  price: number;
  gstRate: number;
  qty?: number;
}

export interface BillTotals {
  subtotal: number;
  gstTotal: number;
  total: number;
}

/**
 * Compute GST totals for a set of bill lines.
 * Prices are treated as exclusive of GST (standard for GST-registered invoices).
 */
export function computeBill(lines: BillLine[], discount = 0): BillTotals {
  let subtotal = 0;
  let gstTotal = 0;
  for (const line of lines) {
    const qty = line.qty ?? 1;
    const amount = round2(line.price * qty);
    subtotal = round2(subtotal + amount);
    gstTotal = round2(gstTotal + round2((amount * line.gstRate) / 100));
  }
  const discounted = round2(subtotal - discount);
  const total = round2(discounted + gstTotal);
  return { subtotal, gstTotal, total };
}

/** GSTIN formatting helper (15-char alphanumeric Indian GSTIN). */
export function isGstinValid(gstin: string): boolean {
  return /^[0-9A-Z]{15}$/.test(gstin.toUpperCase());
}
