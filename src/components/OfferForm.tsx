"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui";
import { createOffer, updateOffer } from "@/lib/actions/loyalty";
import type { Offer, DiscountType } from "@/generated/prisma/client";

const inputCls =
  "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20";

interface Props {
  open: boolean;
  onClose: () => void;
  initial?: Offer;
}

export default function OfferForm({ open, onClose, initial }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [discountType, setDiscountType] = useState<DiscountType>(
    initial?.discountType ?? "PERCENTAGE"
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const input = {
      title: String(fd.get("title") ?? ""),
      description: String(fd.get("description") ?? "") || undefined,
      discountType: fd.get("discountType") as DiscountType,
      discountValue: Number(fd.get("discountValue")),
      minSpend: Number(fd.get("minSpend")) || 0,
      validFrom: String(fd.get("validFrom") ?? "") || null,
      validTo: String(fd.get("validTo") ?? "") || null,
      active: fd.get("active") === "on",
    };
    const res = initial ? await updateOffer(initial.id, input) : await createOffer(input);
    if ("error" in res) {
      setError(res.error ?? "Something went wrong.");
      setBusy(false);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Edit offer" : "New offer"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Offer title *</label>
          <input
            name="title"
            required
            defaultValue={initial?.title}
            placeholder="e.g. 20% off bridal packages"
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Description</label>
          <textarea
            name="description"
            rows={2}
            defaultValue={initial?.description ?? ""}
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Discount type</label>
            <select
              name="discountType"
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as DiscountType)}
              className={inputCls}
            >
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FLAT">Flat (₹)</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">
              Value {discountType === "PERCENTAGE" ? "(%)" : "(₹)"}
            </label>
            <input
              name="discountValue"
              type="number"
              min={0}
              step="0.01"
              required
              defaultValue={initial?.discountValue ?? 10}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Min. spend (₹)</label>
            <input
              name="minSpend"
              type="number"
              min={0}
              step="0.01"
              defaultValue={initial?.minSpend ?? 0}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">Valid from</label>
              <input
                name="validFrom"
                type="date"
                defaultValue={initial?.validFrom?.toISOString().slice(0, 10) ?? ""}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">Valid to</label>
              <input
                name="validTo"
                type="date"
                defaultValue={initial?.validTo?.toISOString().slice(0, 10) ?? ""}
                className={inputCls}
              />
            </div>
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
            {busy ? "Saving…" : initial ? "Save changes" : "Create offer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
