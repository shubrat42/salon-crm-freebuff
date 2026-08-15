"use client";

import { useRouter } from "next/navigation";
import { updateAppointmentStatus } from "@/lib/actions/appointments";
import type { AppointmentStatus } from "@/generated/prisma/client";

const OPTIONS: AppointmentStatus[] = [
  "BOOKED",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

export default function StatusSelect({
  appointmentId,
  status,
}: {
  appointmentId: number;
  status: AppointmentStatus;
}) {
  const router = useRouter();

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const value = e.target.value as AppointmentStatus;
    await updateAppointmentStatus(appointmentId, value);
    router.refresh();
  }

  return (
    <select
      value={status}
      onChange={handleChange}
      className="cursor-pointer rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-700 outline-none transition hover:border-stone-300"
      title="Change status"
    >
      {OPTIONS.map((s) => (
        <option key={s} value={s}>
          {s.replace("_", " ")}
        </option>
      ))}
    </select>
  );
}
