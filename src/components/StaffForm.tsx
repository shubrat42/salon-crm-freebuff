"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui";
import { createStaff, updateStaff } from "@/lib/actions/staff";
import type { Staff, StaffRole, CommissionType } from "@/generated/prisma/client";

const ROLES: StaffRole[] = ["OWNER", "MANAGER", "STYLIST", "BARBER", "THERAPIST", "RECEPTIONIST", "OTHER"];
const COMMISSION_TYPES: CommissionType[] = ["NONE", "PERCENTAGE", "FIXED"];

const inputCls =
  "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20";

interface Props {
  open: boolean;
  onClose: () => void;
  initial?: Staff;
}

export default function StaffForm({ open, onClose, initial }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [commissionType, setCommissionType] = useState<CommissionType>(
    initial?.commissionType ?? "NONE"
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const input = {
      name: String(fd.get("name") ?? ""),
      phone: String(fd.get("phone") ?? "") || undefined,
      email: String(fd.get("email") ?? "") || undefined,
      password: String(fd.get("password") ?? "") || undefined,
      role: fd.get("role") as StaffRole,
      commissionType: fd.get("commissionType") as CommissionType,
      commissionRate: Number(fd.get("commissionRate")),
      active: fd.get("active") === "on",
    };
    const res = initial ? await updateStaff(initial.id, input) : await createStaff(input);
    if ("error" in res) {
      setError(res.error ?? "Something went wrong.");
      setBusy(false);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? `Edit ${initial.name}` : "Add staff member"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Full name *</label>
            <input name="name" required defaultValue={initial?.name} className={inputCls} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Phone</label>
            <input name="phone" defaultValue={initial?.phone ?? ""} className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Role</label>
            <select name="role" defaultValue={initial?.role ?? "STYLIST"} className={inputCls}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.toLowerCase()}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Commission type</label>
            <select
              name="commissionType"
              value={commissionType}
              onChange={(e) => setCommissionType(e.target.value as CommissionType)}
              className={inputCls}
            >
              {COMMISSION_TYPES.map((c) => (
                <option key={c} value={c}>
                  {c.toLowerCase()}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">
              Commission {commissionType === "PERCENTAGE" ? "(%)" : commissionType === "FIXED" ? "(₹ / bill)" : ""}
            </label>
            <input
              name="commissionRate"
              type="number"
              min={0}
              step="0.01"
              defaultValue={initial?.commissionRate ?? 0}
              disabled={commissionType === "NONE"}
              className={`${inputCls} disabled:bg-stone-50 disabled:text-stone-400`}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Active</label>
            <div className="flex h-10 items-center">
              <input
                name="active"
                type="checkbox"
                defaultChecked={initial ? initial.active : true}
                className="h-4 w-4 accent-rose-600"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-stone-50 p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">
            Login access (optional)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">Email</label>
              <input
                name="email"
                type="email"
                defaultValue={initial?.email ?? ""}
                placeholder="staff@yoursalon.in"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">
                {initial ? "New password (leave blank to keep)" : "Password"}
              </label>
              <input
                name="password"
                type="password"
                defaultValue=""
                placeholder={initial ? "••••••••" : "Set a password"}
                className={inputCls}
              />
            </div>
          </div>
          <p className="mt-2 text-[11px] text-stone-400">
            Staff with an email + password can sign in to the CRM.
          </p>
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
            {busy ? "Saving…" : initial ? "Save changes" : "Add staff member"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
