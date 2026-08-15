import { prisma } from "@/lib/prisma";
import { wallDate, dayEnd, fmtWall, todayInputDate } from "@/lib/dates";
import AppointmentsClient from "@/components/appointments/AppointmentsClient";

export const dynamic = "force-dynamic";

export const metadata = { title: "Appointments — Salon CRM" };

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; new?: string; edit?: string }>;
}) {
  const params = await searchParams;

  const rawDate = params.date;
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(rawDate ?? "") ? rawDate! : todayInputDate();
  const [y, m, d] = dateStr.split("-").map(Number);
  const day = wallDate(y, m, d);

  const [appointments, clients, staff, services] = await Promise.all([
    prisma.appointment.findMany({
      where: { startAt: { gte: day, lt: dayEnd(day) } },
      include: {
        client: true,
        staff: true,
        services: { select: { id: true, name: true, serviceId: true, durationMin: true } },
      },
      orderBy: { startAt: "asc" },
    }),
    prisma.client.findMany({ orderBy: { name: "asc" } }),
    prisma.staff.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.service.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  const dateLabel = fmtWall(day, "EEEE, dd MMMM yyyy");

  return (
    <AppointmentsClient
      dateStr={dateStr}
      dateLabel={dateLabel}
      appointments={appointments}
      clients={clients}
      staff={staff}
      services={services}
      initialNew={params.new === "1"}
      initialEditId={params.edit ? Number(params.edit) : null}
    />
  );
}
