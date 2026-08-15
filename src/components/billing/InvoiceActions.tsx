"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Printer, Banknote, RotateCcw } from "lucide-react";
import { recordPayment, refundInvoice } from "@/lib/actions/billing";
import { inr } from "@/lib/money";
import type { PaymentMode } from "@/generated/prisma/client";

const MODES: PaymentMode[] = ["CASH", "UPI", "CARD", "WALLET", "BANK_TRANSFER", "OTHER"];

export default function InvoiceActions({
  invoiceId,
  total,
  paidAmount,
  paymentStatus,
}: {
  invoiceId: number;
  total: number;
  paidAmount: number;
  paymentStatus: string;
}) {
  const router = useRouter();
  const [paying, setPaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const balance = Math.max(0, total - paidAmount);
  const canPay = paymentStatus !== "PAID" && paymentStatus !== "REFUNDED" && balance > 0;

  async function handlePay(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const amount = Number(fd.get("amount"));
    if (!amount || amount <= 0) {
      setError("Enter an amount.");
      setBusy(false);
      return;
    }
    const res = await recordPayment(invoiceId, amount, fd.get("mode") as PaymentMode);
    if ("error" in res) setError(res.error ?? "Something went wrong.");
    else {
      setPaying(false);
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 shadow-sm transition hover:bg-stone-50"
      >
        <Printer className="h-4 w-4" /> Print receipt
      </button>

      {canPay && (
        <button
          onClick={() => setPaying((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Banknote className="h-4 w-4" /> Record payment
        </button>
      )}

      {(paymentStatus === "PAID" || paymentStatus === "PARTIAL") && (
        <button
          onClick={async () => {
            if (!window.confirm("Mark this invoice as refunded?")) return;
            await refundInvoice(invoiceId);
            router.refresh();
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 shadow-sm transition hover:bg-red-50 hover:text-red-600"
        >
          <RotateCcw className="h-4 w-4" /> Refund
        </button>
      )}

      {paying && (
        <form
          onSubmit={handlePay}
          className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2"
        >
          <input
            name="amount"
            type="number"
            min={0.01}
            step="0.01"
            max={balance}
            placeholder={`Up to ${inr(balance)}`}
            className="w-32 rounded-lg border border-stone-300 px-3 py-1.5 text-sm outline-none focus:border-emerald-500"
          />
          <select
            name="mode"
            className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm outline-none"
          >
            {MODES.map((m) => (
              <option key={m} value={m}>
                {m.replace("_", " ")}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save"}
          </button>
          {error && <p className="w-full text-xs text-red-600">{error}</p>}
        </form>
      )}
    </div>
  );
}
