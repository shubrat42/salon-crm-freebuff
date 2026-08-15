"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, UserPlus } from "lucide-react";
import ClientForm from "@/components/ClientForm";

export default function ClientsClient({
  initialNew,
  q,
}: {
  initialNew?: boolean;
  q?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(Boolean(initialNew));

  return (
    <>
      <div className="flex items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const value = String(form.get("q") ?? "").trim();
            router.push(`/clients${value ? `?q=${encodeURIComponent(value)}` : ""}`);
            router.refresh();
          }}
          className="relative"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Search name, phone…"
            className="w-56 rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm shadow-sm outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
          />
        </form>
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700"
        >
          <UserPlus className="h-4 w-4" /> Add client
        </button>
      </div>
      <ClientForm open={open} onClose={() => setOpen(false)} />
    </>
  );
}
