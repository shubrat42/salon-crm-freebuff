"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";

export default function RunRemindersButton({
  action,
}: {
  action: () => Promise<{ ok: boolean; sent: number }>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleClick() {
    setBusy(true);
    setResult(null);
    const res = await action();
    setResult(`${res.sent} reminder${res.sent === 1 ? "" : "s"} sent`);
    setBusy(false);
    router.refresh();
    setTimeout(() => setResult(null), 4000);
  }

  return (
    <div className="flex items-center gap-2">
      {result && <span className="text-sm font-medium text-emerald-600">{result}</span>}
      <button
        onClick={handleClick}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800 disabled:opacity-60"
      >
        <Play className="h-4 w-4" /> {busy ? "Sending…" : "Run due reminders"}
      </button>
    </div>
  );
}
