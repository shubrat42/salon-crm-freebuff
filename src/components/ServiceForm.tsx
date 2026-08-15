"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui";
import { createService, updateService } from "@/lib/actions/services";
import type { Service } from "@/generated/prisma/client";

const CATEGORIES = [
  "Haircut & Styling",
  "Hair Colour",
  "Facial & Skin",
  "Bridal",
  "Spa & Massage",
  "Nails",
  "Waxing & Grooming",
  "Makeup",
  "Men's Grooming",
  "Kids",
];

const inputCls =
  "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20";

interface Props {
  open: boolean;
  onClose: () => void;
  initial?: Service;
  categories?: string[];
}

export default function ServiceForm({ open, onClose, initial, categories }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [customMode, setCustomMode] = useState(
    Boolean(initial && !CATEGORIES.includes(initial.category))
  );
  const [customValue, setCustomValue] = useState(
    initial && !CATEGORIES.includes(initial.category) ? initial.category : ""
  );

  const allCategories = Array.from(new Set([...CATEGORIES, ...(categories ?? [])]));

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const picked = String(fd.get("category") ?? "");
    const input = {
      name: String(fd.get("name") ?? ""),
      category: picked === "__custom__" ? customValue : picked,
      durationMin: Number(fd.get("durationMin")),
      price: Number(fd.get("price")),
      gstRate: Number(fd.get("gstRate")),
      active: fd.get("active") === "on",
    };
    const res = initial ? await updateService(initial.id, input) : await createService(input);
    if ("error" in res) {
      setError(res.error);
      setBusy(false);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Edit service" : "Add service"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Service name *</label>
          <input
            name="name"
            required
            defaultValue={initial?.name}
            placeholder="e.g. Haircut & Blow Dry"
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Category</label>
            <select
              name="category"
              defaultValue={
                initial && !CATEGORIES.includes(initial.category)
                  ? "__custom__"
                  : initial?.category ?? CATEGORIES[0]
              }
              onChange={(e) => {
                setCustomMode(e.target.value === "__custom__");
                if (e.target.value !== "__custom__") setCustomValue("");
              }}
              className={inputCls}
            >
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="__custom__">Custom…</option>
            </select>
            {customMode && (
              <input
                value={customValue}
                onChange={(e) => setCustomValue(e.target.value)}
                placeholder="New category name"
                className={`${inputCls} mt-2`}
              />
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Duration (min)</label>
            <input
              name="durationMin"
              type="number"
              min={5}
              step={5}
              required
              defaultValue={initial?.durationMin ?? 30}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Price (₹) *</label>
            <input
              name="price"
              type="number"
              min={0}
              step="0.01"
              required
              defaultValue={initial?.price}
              placeholder="0"
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">GST rate (%)</label>
            <input
              name="gstRate"
              type="number"
              min={0}
              max={28}
              step="0.1"
              defaultValue={initial?.gstRate ?? 18}
              className={inputCls}
            />
            <p className="mt-1 text-[11px] text-stone-400">Salon services are 18% GST.</p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input
            name="active"
            type="checkbox"
            defaultChecked={initial ? initial.active : true}
            className="h-4 w-4 accent-rose-600"
          />
          Active (bookable)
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
            {busy ? "Saving…" : initial ? "Save changes" : "Add service"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
