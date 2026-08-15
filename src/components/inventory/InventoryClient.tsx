"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import InventoryItemForm from "@/components/InventoryItemForm";
import DeleteButton from "@/components/DeleteButton";
import { deleteInventoryItem } from "@/lib/actions/inventory";
import type { InventoryItem } from "@/generated/prisma/client";

export default function InventoryClient({ initialNew }: { initialNew?: boolean }) {
  const [open, setOpen] = useState(Boolean(initialNew));
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700"
      >
        <Plus className="h-4 w-4" /> Add item
      </button>
      <InventoryItemForm open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function EditInventoryButton({ item }: { item: InventoryItem }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
        title="Edit"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <DeleteButton
        onDelete={async () => {
          await deleteInventoryItem(item.id);
          router.refresh();
        }}
      />
      <InventoryItemForm open={open} onClose={() => setOpen(false)} initial={item} />
    </div>
  );
}
