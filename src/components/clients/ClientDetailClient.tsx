"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import ClientForm from "@/components/ClientForm";
import { adjustClientPoints } from "@/lib/actions/clients";
import type { Client } from "@/generated/prisma/client";

export function EditClientButton({ client }: { client: Client }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 shadow-sm transition hover:bg-stone-50"
      >
        <Pencil className="h-4 w-4" /> Edit profile
      </button>
      <ClientForm open={open} onClose={() => setOpen(false)} initial={client} />
    </>
  );
}

export function AdjustPointsForm({ client }: { client: Client }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const points = Number(fd.get("points"));
    const res = await adjustClientPoints(client.id, points, String(fd.get("reason") ?? ""));
    if ("error" in res) setError(res.error ?? "Something went wrong.");
    else {
      setError(null);
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2">
      <div>
        <label className="mb-1 block text-xs font-medium text-stone-500">Points</label>
        <input
          name="points"
          type="number"
          required
          step="1"
          placeholder="+10 or -50"
          className="w-28 rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
        />
      </div>
      <div className="min-w-40 flex-1">
        <label className="mb-1 block text-xs font-medium text-stone-500">Reason</label>
        <input
          name="reason"
          required
          placeholder="Birthday bonus, referral, redemption…"
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
        />
      </div>
      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
      >
        <Plus className="h-4 w-4" /> Apply
      </button>
      {error && <p className="w-full text-xs text-red-600">{error}</p>}
    </form>
  );
}
