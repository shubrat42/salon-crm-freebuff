"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui";
import { createClient, updateClient } from "@/lib/actions/clients";
import type { Client, Gender, MembershipTier } from "@/generated/prisma/client";

const TIERS: MembershipTier[] = ["NONE", "SILVER", "GOLD", "PLATINUM"];
const GENDERS: Gender[] = ["MALE", "FEMALE", "OTHER"];

interface Props {
  open: boolean;
  onClose: () => void;
  initial?: Client;
}

const inputCls =
  "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20";

export default function ClientForm({ open, onClose, initial }: Props) {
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
      phone: String(fd.get("phone") ?? ""),
      email: String(fd.get("email") ?? "") || undefined,
      gender: (fd.get("gender") as Gender) || null,
      dateOfBirth: String(fd.get("dateOfBirth") ?? "") || null,
      city: String(fd.get("city") ?? "") || undefined,
      notes: String(fd.get("notes") ?? "") || undefined,
      membershipTier: (fd.get("membershipTier") as MembershipTier) ?? "NONE",
    };
    const res = initial ? await updateClient(initial.id, input) : await createClient(input);
    if ("error" in res) {
      setError(res.error);
      setBusy(false);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? `Edit ${initial.name}` : "Add client"} wide>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Full name *</label>
            <input name="name" required defaultValue={initial?.name} className={inputCls} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Phone *</label>
            <input
              name="phone"
              required
              defaultValue={initial?.phone}
              pattern="[0-9+ -]{10,15}"
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Email</label>
            <input name="email" type="email" defaultValue={initial?.email ?? ""} className={inputCls} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Gender</label>
            <select name="gender" defaultValue={initial?.gender ?? ""} className={inputCls}>
              <option value="">—</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g.toLowerCase()}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Date of birth</label>
            <input
              name="dateOfBirth"
              type="date"
              defaultValue={initial?.dateOfBirth?.toISOString().slice(0, 10) ?? ""}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">City</label>
            <input name="city" defaultValue={initial?.city ?? ""} className={inputCls} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Membership tier</label>
            <select name="membershipTier" defaultValue={initial?.membershipTier ?? "NONE"} className={inputCls}>
              {TIERS.map((t) => (
                <option key={t} value={t}>
                  {t === "NONE" ? "No membership" : t.toLowerCase()}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Notes</label>
          <textarea
            name="notes"
            rows={2}
            defaultValue={initial?.notes ?? ""}
            placeholder="Preferences, allergies, favourite stylist…"
            className={inputCls}
          />
        </div>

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
            {busy ? "Saving…" : initial ? "Save changes" : "Add client"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
