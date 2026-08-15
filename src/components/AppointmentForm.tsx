"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui";
import { createAppointment, updateAppointment } from "@/lib/actions/appointments";
import { todayInputDate } from "@/lib/dates";
import type {
  Client,
  Service,
  Staff,
  Appointment,
  AppointmentStatus,
} from "@/generated/prisma/client";

const STATUS_OPTIONS: AppointmentStatus[] = [
  "BOOKED",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

interface Props {
  open: boolean;
  onClose: () => void;
  clients: Client[];
  staff: Staff[];
  services: Service[];
  initial?: Appointment & { services: { serviceId: number }[] };
  defaultDate?: string;
}

export default function AppointmentForm({
  open,
  onClose,
  clients,
  staff,
  services,
  initial,
  defaultDate,
}: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newClient, setNewClient] = useState(false);
  const [selectedServices, setSelectedServices] = useState<number[]>(
    initial?.services.map((s) => s.serviceId) ?? []
  );

  const [date, setDate] = useState(initial ? initial.startAt.toISOString().slice(0, 10) : defaultDate ?? todayInputDate());
  const [time, setTime] = useState(initial ? initial.startAt.toISOString().slice(11, 16) : "10:00");

  function toggleService(id: number) {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const input = {
      clientId: newClient || !fd.get("clientId") ? undefined : Number(fd.get("clientId")),
      newClientName: newClient ? String(fd.get("newClientName") ?? "") : undefined,
      newClientPhone: newClient ? String(fd.get("newClientPhone") ?? "") : undefined,
      date,
      time,
      staffId: fd.get("staffId") ? Number(fd.get("staffId")) : null,
      serviceIds: selectedServices,
      notes: String(fd.get("notes") ?? ""),
      status: (fd.get("status") as AppointmentStatus) || undefined,
    };
    const res = initial
      ? await updateAppointment(initial.id, input)
      : await createAppointment(input);
    if ("error" in res) {
      setError(res.error ?? "Something went wrong.");
      setBusy(false);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Edit appointment" : "New appointment"} wide>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Client */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-sm font-medium text-stone-700">Client</label>
            <button
              type="button"
              onClick={() => setNewClient((v) => !v)}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              {newClient ? "Pick existing client" : "+ New client (walk-in)"}
            </button>
          </div>
          {newClient ? (
            <div className="grid grid-cols-2 gap-3">
              <input
                name="newClientName"
                required
                placeholder="Full name"
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
              />
              <input
                name="newClientPhone"
                required
                placeholder="Phone (10 digits)"
                pattern="[0-9+ -]{10,15}"
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
              />
            </div>
          ) : (
            <select
              name="clientId"
              required
              defaultValue={initial?.clientId ?? ""}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
            >
              <option value="" disabled>
                Select client…
              </option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.phone}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Date / time / staff */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Time</label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Staff</label>
            <select
              name="staffId"
              defaultValue={initial?.staffId ?? ""}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
            >
              <option value="">Unassigned</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Services */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Services</label>
          <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-stone-200 p-2">
            {services.length === 0 && (
              <p className="px-2 py-1 text-sm text-stone-400">
                No services yet — add some under Services first.
              </p>
            )}
            {services.map((s) => (
              <label
                key={s.id}
                className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                  selectedServices.includes(s.id)
                    ? "bg-rose-50 text-rose-700"
                    : "hover:bg-stone-50"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={selectedServices.includes(s.id)}
                    onChange={() => toggleService(s.id)}
                    className="h-4 w-4 accent-rose-600"
                  />
                  {s.name}
                  <span className="text-xs text-stone-400">{s.durationMin} min</span>
                </span>
                <span className="text-xs font-medium text-stone-500">₹{s.price}</span>
              </label>
            ))}
          </div>
        </div>

        {initial && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Status</label>
            <select
              name="status"
              defaultValue={initial.status}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Notes</label>
          <textarea
            name="notes"
            rows={2}
            defaultValue={initial?.notes ?? ""}
            placeholder="Hair colour, preferences, allergies…"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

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
            {busy ? "Saving…" : initial ? "Save changes" : "Book appointment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
