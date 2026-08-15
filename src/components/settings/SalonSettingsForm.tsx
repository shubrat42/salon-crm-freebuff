"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { updateSalon } from "@/lib/actions/settings";
import type { Salon } from "@/generated/prisma/client";

const inputCls =
  "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20";

export default function SalonSettingsForm({ salon }: { salon: Salon | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    const fd = new FormData(e.currentTarget);
    const res = await updateSalon({
      name: String(fd.get("name") ?? ""),
      tagline: String(fd.get("tagline") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      email: String(fd.get("email") ?? ""),
      address: String(fd.get("address") ?? ""),
      city: String(fd.get("city") ?? ""),
      state: String(fd.get("state") ?? ""),
      gstin: String(fd.get("gstin") ?? ""),
      whatsappNumber: String(fd.get("whatsappNumber") ?? ""),
    });
    if ("error" in res) {
      setError(res.error ?? "Something went wrong.");
    } else {
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 3000);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Salon name *</label>
          <input name="name" required defaultValue={salon?.name ?? ""} className={inputCls} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Tagline</label>
          <input name="tagline" defaultValue={salon?.tagline ?? ""} placeholder="Beauty • Hair • Spa" className={inputCls} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Phone</label>
          <input name="phone" defaultValue={salon?.phone ?? ""} className={inputCls} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Email</label>
          <input name="email" type="email" defaultValue={salon?.email ?? ""} className={inputCls} />
        </div>
        <div className="col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Address</label>
          <input name="address" defaultValue={salon?.address ?? ""} className={inputCls} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">City</label>
          <input name="city" defaultValue={salon?.city ?? ""} className={inputCls} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">State</label>
          <input name="state" defaultValue={salon?.state ?? ""} className={inputCls} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">GSTIN</label>
          <input
            name="gstin"
            defaultValue={salon?.gstin ?? ""}
            placeholder="29ABCDE1234F1Z5"
            className={inputCls}
          />
          <p className="mt-1 text-[11px] text-stone-400">Printed on invoices.</p>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">WhatsApp number</label>
          <input
            name="whatsappNumber"
            defaultValue={salon?.whatsappNumber ?? ""}
            placeholder="+91 98765 43210"
            className={inputCls}
          />
          <p className="mt-1 text-[11px] text-stone-400">Used as the sender name in reminders.</p>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
        >
          <Save className="h-4 w-4" /> {busy ? "Saving…" : "Save settings"}
        </button>
        {saved && <span className="text-sm font-medium text-emerald-600">Saved ✓</span>}
      </div>
    </form>
  );
}
