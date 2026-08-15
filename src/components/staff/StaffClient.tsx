"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import StaffForm from "@/components/StaffForm";
import DeleteButton from "@/components/DeleteButton";
import { deleteStaff } from "@/lib/actions/staff";
import type { Staff } from "@/generated/prisma/client";

export default function StaffClient({ initialNew }: { initialNew?: boolean }) {
  const [open, setOpen] = useState(Boolean(initialNew));
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700"
      >
        <Plus className="h-4 w-4" /> Add staff
      </button>
      <StaffForm open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function EditStaffButton({ staff }: { staff: Staff }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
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
        label="Deactivate"
        confirmText="Deactivate this staff member? They'll keep their history but can't log in or be assigned."
        onDelete={async () => {
          await deleteStaff(staff.id);
          router.refresh();
        }}
      />
      <StaffForm open={open} onClose={() => setOpen(false)} initial={staff} />
    </div>
  );
}
