import Link from "next/link";
import {
  CalendarDays,
  IndianRupee,
  Users,
  PackageX,
  Plus,
  UserPlus,
  Receipt,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import type { AppointmentStatus, PaymentStatus } from "@/generated/prisma/client";
import { todayStart, todayEnd, fmtWall, fmtIST } from "@/lib/dates";
import { inrCompact, inr } from "@/lib/money";
import { StatCard, Card, Badge, EmptyState } from "@/components/ui";
import { appointmentTone, paymentTone } from "@/lib/labels";

export const dynamic = "force-dynamic";

const ACTIVE_STATUSES: AppointmentStatus[] = ["BOOKED", "CONFIRMED", "IN_PROGRESS"];
const CLOSED_STATUSES: AppointmentStatus[] = ["CANCELLED", "NO_SHOW"];
const PAID_STATUSES: PaymentStatus[] = ["PAID", "PARTIAL"];
const UNPAID_STATUSES: PaymentStatus[] = ["PENDING", "PARTIAL"];

export default async function DashboardPage() {
  const start = todayStart();
  const end = todayEnd();
  const now = new Date();

  const [
    todayAppointments,
    revenueAgg,
    totalClients,
    lowStock,
    upcoming,
    pendingInvoices,
  ] = await Promise.all([
    prisma.appointment.findMany({
      where: { startAt: { gte: start, lt: end }, status: { notIn: CLOSED_STATUSES } },
      include: { client: true, staff: true, services: true },
      orderBy: { startAt: "asc" },
    }),
    prisma.invoice.aggregate({
      _sum: { paidAmount: true },
      where: { createdAt: { gte: start, lt: end }, paymentStatus: { in: PAID_STATUSES } },
    }),
    prisma.client.count(),
    prisma.inventoryItem.findMany({
      where: { active: true, quantityOnHand: { lte: prisma.inventoryItem.fields.reorderLevel } },
      orderBy: { quantityOnHand: "asc" },
      take: 6,
    }),
    prisma.appointment.findMany({
      where: { startAt: { gte: now }, status: { in: ACTIVE_STATUSES } },
      include: { client: true, staff: true, services: true },
      orderBy: { startAt: "asc" },
      take: 6,
    }),
    prisma.invoice.count({
      where: { paymentStatus: { in: UNPAID_STATUSES } },
    }),
  ]);

  const revenueToday = revenueAgg._sum.paidAmount ?? 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          {fmtIST(new Date(), "EEEE, dd MMMM yyyy")}
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Here&apos;s what&apos;s happening at your salon today.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's appointments"
          value={String(todayAppointments.length)}
          hint={`${todayAppointments.filter((a) => a.status === "COMPLETED").length} completed`}
          icon={<CalendarDays className="h-5 w-5" />}
          tone="rose"
        />
        <StatCard
          label="Revenue today"
          value={inrCompact(revenueToday)}
          hint={`${pendingInvoices} unpaid invoice${pendingInvoices === 1 ? "" : "s"}`}
          icon={<IndianRupee className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Total clients"
          value={String(totalClients)}
          hint="Registered in the CRM"
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="Low stock items"
          value={String(lowStock.length)}
          hint="At or below reorder level"
          icon={<PackageX className="h-5 w-5" />}
          tone="amber"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card
          title="Today's schedule"
          className="lg:col-span-2"
          action={
            <Link
              href="/appointments"
              className="text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              View all →
            </Link>
          }
        >
          {todayAppointments.length === 0 ? (
            <EmptyState title="No appointments today" hint="Enjoy the quiet — or add a walk-in." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {todayAppointments.map((a) => (
                <li key={a.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="w-20 shrink-0 text-sm font-semibold text-stone-700">
                    {fmtWall(a.startAt, "hh:mm a")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-900">{a.client.name}</p>
                    <p className="truncate text-xs text-stone-500">
                      {a.services.map((s) => s.name).join(", ") || "—"}
                    </p>
                  </div>
                  <div className="hidden w-28 truncate text-right text-xs text-stone-500 sm:block">
                    {a.staff?.name ?? "Unassigned"}
                  </div>
                  <Badge tone={appointmentTone(a.status)}>{a.status.replace("_", " ")}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Upcoming"
          action={
            <Link
              href="/appointments"
              className="text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              Full calendar →
            </Link>
          }
        >
          {upcoming.length === 0 ? (
            <EmptyState title="Nothing booked ahead" />
          ) : (
            <ul className="divide-y divide-stone-100">
              {upcoming.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-600">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-900">{a.client.name}</p>
                    <p className="text-xs text-stone-500">{fmtWall(a.startAt, "dd MMM, hh:mm a")}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title="Quick actions">
          <div className="grid grid-cols-1 gap-2 p-4">
            <Link
              href="/appointments?new=1"
              className="flex items-center gap-3 rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              <Plus className="h-4 w-4" /> New appointment
            </Link>
            <Link
              href="/clients?new=1"
              className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              <UserPlus className="h-4 w-4" /> Add client
            </Link>
            <Link
              href="/billing?new=1"
              className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              <Receipt className="h-4 w-4" /> Create invoice
            </Link>
          </div>
        </Card>

        <Card
          title="Low stock alerts"
          className="lg:col-span-2"
          action={
            <Link
              href="/inventory"
              className="text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              Manage inventory →
            </Link>
          }
        >
          {lowStock.length === 0 ? (
            <EmptyState title="All stocked up" hint="No items at or below their reorder level." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {lowStock.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-5 py-3">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-900">{item.name}</p>
                    <p className="text-xs text-stone-500">{item.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-amber-600">
                      {item.quantityOnHand} {item.unit}
                    </p>
                    <p className="text-[11px] text-stone-400">reorder at {item.reorderLevel}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
