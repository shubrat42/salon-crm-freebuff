"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { recordStockMovement } from "@/lib/actions/inventory";
import type { InventoryTransactionType } from "@/generated/prisma/client";

const TYPES: { value: InventoryTransactionType; label: string; up: boolean }[] = [
  { value: "PURCHASE", label: "Stock in", up: true },
  { value: "USAGE", label: "Stock out", up: false },
  { value: "WASTAGE", label: "Wastage", up: false },
  { value: "ADJUSTMENT", label: "Adjust", up: true },
];

export default function StockMovement({ itemId }: { itemId: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<InventoryTransactionType>("PURCHASE");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await recordStockMovement(
      itemId,
      type,
      Number(fd.get("quantity")),
      String(fd.get("note") ?? "")
    );
    if ("error" in res) setError(res.error ?? "Something went wrong.");
    else {
      setOpen(false);
      router.refresh();
    }
    setBusy(false);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-600 transition hover:bg-stone-50"
      >
        Update stock
      </button>
    );
  }

  const active = TYPES.find((t) => t.value === type)!;

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/60 p-1.5"
    >
      <select
        value={type}
        onChange={(e) => setType(e.target.value as InventoryTransactionType)}
        className="rounded-md border border-stone-200 bg-white px-2 py-1.5 text-xs outline-none"
      >
        {TYPES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>
      <input
        name="quantity"
        type="number"
        min={0.01}
        step="0.01"
        required
        placeholder="Qty"
        className="w-20 rounded-md border border-stone-200 bg-white px-2 py-1.5 text-xs outline-none"
      />
      <input
        name="note"
        placeholder="Note"
        className="w-28 rounded-md border border-stone-200 bg-white px-2 py-1.5 text-xs outline-none"
      />
      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center gap-1 rounded-md bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
      >
        {active.up ? <ArrowDownToLine className="h-3 w-3" /> : <ArrowUpFromLine className="h-3 w-3" />}
        Save
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="rounded-md px-2 py-1.5 text-xs text-stone-500 hover:text-stone-800"
      >
        Cancel
      </button>
      {error && <p className="w-full text-[11px] text-red-600">{error}</p>}
    </form>
  );
}
