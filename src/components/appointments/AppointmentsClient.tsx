"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, CalendarDays, Pencil } from "lucide-react";
import AppointmentForm from "@/components/AppointmentForm";
import StatusSelect from "@/components/StatusSelect";
import DeleteButton from "@/components/DeleteButton";
import { Badge, EmptyState } from "@/components/ui";
import { fmtWall } from "@/lib/dates";
import { deleteAppointment } from "@/lib/actions/appointments";
import { appointmentTone } from "@/lib/labels";
import type { Appointment, Client, Service, Staff } from "@/generated/prisma/client";

type ApptWithRelations = Appointment & {
  client: Client;
  staff: Staff | null;
  services: { id: number; name: string; serviceId: number; durationMin: number }[];
};

interface Props {
  dateStr: string;
  dateLabel: string;
  appointments: ApptWithRelations[];
  clients: Client[];
  staff: Staff[];
  services: Service[];
  initialNew?: boolean;
  initialEditId?: number | null;
}

function dayHref(dateStr: string) {
  return `/appointments?date=${dateStr}`;
}

export default function AppointmentsClient({
  dateStr,
  dateLabel,
  appointments,
  clients,
  staff,
  services,
  initialNew,
  initialEditId,
}: Props) {
  const router = useRouter();
  const [newOpen, setNewOpen] = useState(Boolean(initialNew));
  const [editAppt, setEditAppt] = useState<ApptWithRelations | null>(
    appointments.find((a) => a.id === initialEditId) ?? null
  );

  function closeModal() {
    setNewOpen(false);
    setEditAppt(null);
    router.replace(`/appointments?date=${dateStr}`);
  }

  const [yy, mm, dd] = dateStr.split("-").map(Number);
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  function shift(days: number) {
    const d = new Date(Date.UTC(yy, mm - 1, dd + days));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
      d.getUTCDate()
    ).padStart(2, "0")}`;
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Appointments</h1>
          <p className="mt-1 text-sm text-stone-500">{dateLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-stone-200 bg-white shadow-sm">
            <Link
              href={dayHref(shift(-1))}
              className="rounded-l-xl p-2.5 text-stone-500 hover:bg-stone-50 hover:text-stone-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <Link
              href={dayHref(todayStr)}
              className="border-x border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Today
            </Link>
            <Link
              href={dayHref(shift(1))}
              className="rounded-r-xl p-2.5 text-stone-500 hover:bg-stone-50 hover:text-stone-800"
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <button
            onClick={() => {
              setEditAppt(null);
              setNewOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700"
          >
            <CalendarDays className="h-4 w-4" /> New appointment
          </button>
        </div>
      </div>

      {appointments.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <EmptyState
            title="No appointments this day"
            hint="Book a new appointment or jump to another date."
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <ul className="divide-y divide-stone-100">
            {appointments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
                <div className="w-24 shrink-0">
                  <p className="text-sm font-bold text-stone-800">{fmtWall(a.startAt, "hh:mm a")}</p>
                  <p className="text-[11px] text-stone-400">{a.durationMin} min</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-stone-900">{a.client.name}</p>
                  <p className="truncate text-xs text-stone-500">
                    {a.services.map((s) => s.name).join(", ") || "—"}
                  </p>
                </div>
                <div className="hidden w-32 truncate text-right text-xs text-stone-500 md:block">
                  {a.staff?.name ?? <span className="italic">Unassigned</span>}
                </div>
                <div className="hidden sm:block">
                  <Badge tone={appointmentTone(a.status)}>{a.status.replace("_", " ")}</Badge>
                </div>
                <div className="flex items-center gap-1">
                  <StatusSelect appointmentId={a.id} status={a.status} />
                  <button
                    onClick={() => {
                      setNewOpen(false);
                      setEditAppt(a);
                    }}
                    className="rounded-lg p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <DeleteButton
                    onDelete={async () => {
                      await deleteAppointment(a.id);
                      router.refresh();
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <AppointmentForm
        open={newOpen}
        onClose={closeModal}
        clients={clients}
        staff={staff}
        services={services}
        defaultDate={dateStr}
      />
      <AppointmentForm
        open={Boolean(editAppt)}
        onClose={closeModal}
        clients={clients}
        staff={staff}
        services={services}
        initial={editAppt ?? undefined}
        defaultDate={dateStr}
      />
    </div>
  );
}
