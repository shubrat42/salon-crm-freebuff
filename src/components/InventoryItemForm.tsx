"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui";
import { createInventoryItem, updateInventoryItem } from "@/lib/actions/inventory";
import type { InventoryItem } from "@/generated/prisma/client";

const inputCls =
  "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20";

interface Props {
  open: boolean;
  onClose: () => void;
  initial?: InventoryItem;
}

export default function InventoryItemForm({ open, onClose, initial }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const input = {
      name: String(fd.get("name") ?? ""),
      category: String(fd.get("category") ?? ""),
      unit: String(fd.get("unit") ?? ""),
      quantityOnHand: Number(fd.get("quantityOnHand")) || 0,
      reorderLevel: Number(fd.get("reorderLevel")) || 0,
      costPrice: Number(fd.get("costPrice")) || 0,
      sellingPrice: fd.get("sellingPrice") ? Number(fd.get("sellingPrice")) : null,
      active: fd.get("active") === "on",
    };
    const res = initial
      ? await updateInventoryItem(initial.id, input)
      : await createInventoryItem(input);
    if ("error" in res) {
      setError(res.error ?? "Something went wrong.");
      setBusy(false);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? `Edit ${initial.name}` : "Add inventory item"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Item name *</label>
          <input
            name="name"
            required
            defaultValue={initial?.name}
            placeholder="e.g. L'Oréal Excellence 4.0"
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Category</label>
            <input
              name="category"
              defaultValue={initial?.category ?? "Products"}
              placeholder="Hair colour, Skincare…"
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Unit</label>
            <input
              name="unit"
              defaultValue={initial?.unit ?? "pcs"}
              placeholder="ml, g, pcs, box…"
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Opening stock</label>
            <input
              name="quantityOnHand"
              type="number"
              min={0}
              step="0.01"
              defaultValue={initial?.quantityOnHand ?? 0}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Reorder level</label>
            <input
              name="reorderLevel"
              type="number"
              min={0}
              step="0.01"
              defaultValue={initial?.reorderLevel ?? 5}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Cost price (₹)</label>
            <input
              name="costPrice"
              type="number"
              min={0}
              step="0.01"
              defaultValue={initial?.costPrice ?? 0}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Selling price (₹)</label>
            <input
              name="sellingPrice"
              type="number"
              min={0}
              step="0.01"
              defaultValue={initial?.sellingPrice ?? ""}
              placeholder="Optional"
              className={inputCls}
            />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input
            name="active"
            type="checkbox"
            defaultChecked={initial ? initial.active : true}
            className="h-4 w-4 accent-rose-600"
          />
          Active
        </label>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {busy ? "Saving…" : initial ? "Save changes" : "Add item"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
