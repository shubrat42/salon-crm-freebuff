"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import ServiceForm from "@/components/ServiceForm";
import DeleteButton from "@/components/DeleteButton";
import { deleteService } from "@/lib/actions/services";
import type { Service } from "@/generated/prisma/client";

export default function ServicesClient({
  initialNew,
  categories,
}: {
  initialNew?: boolean;
  categories: string[];
}) {
  const [open, setOpen] = useState(Boolean(initialNew));
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700"
      >
        <Plus className="h-4 w-4" /> Add service
      </button>
      <ServiceForm open={open} onClose={() => setOpen(false)} categories={categories} />
    </>
  );
}

export function EditServiceButton({ service }: { service: Service }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const categories = [service.category];
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
        title="Edit"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <DeleteButton
        onDelete={async () => {
          await deleteService(service.id);
          router.refresh();
        }}
      />
      <ServiceForm open={open} onClose={() => setOpen(false)} initial={service} categories={categories} />
    </div>
  );
}
