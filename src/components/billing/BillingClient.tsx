"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Receipt } from "lucide-react";
import InvoiceForm from "@/components/InvoiceForm";
import type { Client, Service, Staff, Appointment } from "@/generated/prisma/client";

type UnbilledAppointment = Appointment & {
  client: { id: number; name: string };
  services: { id: number; serviceId: number; name: string; price: number; gstRate: number }[];
};

const FILTERS = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "PARTIAL", label: "Partially paid" },
  { value: "PAID", label: "Paid" },
  { value: "REFUNDED", label: "Refunded" },
];

export default function BillingClient({
  initialNew,
  filter,
  clients,
  appointments,
  services,
  staff,
  defaultClientId,
}: {
  initialNew?: boolean;
  filter: string;
  clients: Client[];
  appointments: UnbilledAppointment[];
  services: Service[];
  staff: Staff[];
  defaultClientId?: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(Boolean(initialNew));

  return (
    <div className="flex items-center gap-2">
      <select
        value={filter}
        onChange={(e) => {
          const v = e.target.value;
          router.push(`/billing${v ? `?status=${v}` : ""}`);
          router.refresh();
        }}
        className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-medium text-stone-700 shadow-sm outline-none focus:border-rose-500"
      >
        {FILTERS.map((f) => (
          <option key={f.value} value={f.value}>
            {f.label}
          </option>
        ))}
      </select>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700"
      >
        <Receipt className="h-4 w-4" /> New invoice
      </button>
      <InvoiceForm
        open={open}
        onClose={() => setOpen(false)}
        clients={clients}
        appointments={appointments}
        services={services}
        staff={staff}
        defaultClientId={defaultClientId}
      />
    </div>
  );
}
