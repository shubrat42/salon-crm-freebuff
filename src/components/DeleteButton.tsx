"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

export default function DeleteButton({
  onDelete,
  label = "Delete",
  confirmText = "Are you sure? This cannot be undone.",
}: {
  onDelete: () => Promise<void>;
  label?: string;
  confirmText?: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 3000);
      return;
    }
    setBusy(true);
    try {
      await onDelete();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={busy}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
        confirming
          ? "bg-red-600 text-white hover:bg-red-700"
          : "text-stone-500 hover:bg-red-50 hover:text-red-600"
      }`}
    >
      <Trash2 className="h-3.5 w-3.5" />
      {busy ? "Deleting…" : confirming ? "Confirm?" : label}
    </button>
  );
}
