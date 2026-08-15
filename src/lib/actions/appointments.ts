"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { fromInputs } from "@/lib/dates";
import { scheduleReminderForAppointment, cancelRemindersForAppointment } from "@/lib/reminders";
import type { AppointmentStatus } from "@/generated/prisma/client";

export interface AppointmentInput {
  clientId?: number;
  newClientName?: string;
  newClientPhone?: string;
  date: string; // yyyy-MM-dd
  time: string; // HH:mm
  staffId?: number | null;
  serviceIds: number[];
  notes?: string;
  status?: AppointmentStatus;
}

async function resolveClient(input: AppointmentInput): Promise<number | { error: string }> {
  if (input.clientId) return input.clientId;
  const name = input.newClientName?.trim();
  const phone = input.newClientPhone?.trim();
  if (!name || !phone) {
    return { error: "Choose a client or enter name + phone for a new one." };
  }
  const existing = await prisma.client.findUnique({ where: { phone } });
  if (existing) return existing.id;
  const created = await prisma.client.create({ data: { name, phone } });
  return created.id;
}

export async function createAppointment(input: AppointmentInput) {
  if (!input.date || !input.time) return { error: "Pick a date and time." };
  if (!input.serviceIds.length) return { error: "Choose at least one service." };

  const clientId = await resolveClient(input);
  if (typeof clientId !== "number") return clientId;

  const services = await prisma.service.findMany({
    where: { id: { in: input.serviceIds } },
  });
  if (services.length !== input.serviceIds.length) {
    return { error: "One or more services no longer exist." };
  }

  const startAt = fromInputs(input.date, input.time);
  const durationMin = services.reduce((sum, s) => sum + s.durationMin, 0);

  const appointment = await prisma.appointment.create({
    data: {
      clientId,
      staffId: input.staffId ?? null,
      startAt,
      durationMin,
      status: input.status ?? "BOOKED",
      notes: input.notes?.trim() || null,
      services: {
        create: services.map((s) => ({
          serviceId: s.id,
          name: s.name,
          price: s.price,
          gstRate: s.gstRate,
          durationMin: s.durationMin,
        })),
      },
    },
  });

  await scheduleReminderForAppointment(appointment.id, startAt, "WHATSAPP");

  revalidatePath("/appointments");
  revalidatePath("/");
  return { ok: true as const, id: appointment.id };
}

export async function updateAppointment(id: number, input: AppointmentInput) {
  const existing = await prisma.appointment.findUnique({ where: { id } });
  if (!existing) return { error: "Appointment not found." };

  const clientId = await resolveClient(input);
  if (typeof clientId !== "number") return clientId;

  const services = await prisma.service.findMany({
    where: { id: { in: input.serviceIds } },
  });
  if (!services.length) return { error: "Choose at least one service." };

  const startAt = input.date && input.time ? fromInputs(input.date, input.time) : existing.startAt;
  const durationMin = services.reduce((sum, s) => sum + s.durationMin, 0);

  await prisma.$transaction([
    prisma.appointmentService.deleteMany({ where: { appointmentId: id } }),
    prisma.appointment.update({
      where: { id },
      data: {
        clientId,
        staffId: input.staffId ?? null,
        startAt,
        durationMin,
        status: input.status ?? existing.status,
        notes: input.notes?.trim() || null,
      },
    }),
    prisma.appointmentService.createMany({
      data: services.map((s) => ({
        appointmentId: id,
        serviceId: s.id,
        name: s.name,
        price: s.price,
        gstRate: s.gstRate,
        durationMin: s.durationMin,
      })),
    }),
  ]);

  await cancelRemindersForAppointment(id);
  await scheduleReminderForAppointment(id, startAt, "WHATSAPP");

  revalidatePath("/appointments");
  revalidatePath("/");
  return { ok: true as const };
}

export async function updateAppointmentStatus(id: number, status: AppointmentStatus) {
  const appointment = await prisma.appointment.update({
    where: { id },
    data: { status },
  });

  if (status === "CANCELLED" || status === "NO_SHOW") {
    await cancelRemindersForAppointment(id);
  }
  if (status === "CONFIRMED" && appointment.startAt.getTime() > Date.now()) {
    await scheduleReminderForAppointment(id, appointment.startAt, "WHATSAPP");
  }

  revalidatePath("/appointments");
  revalidatePath("/");
  return { ok: true as const };
}

export async function deleteAppointment(id: number) {
  await cancelRemindersForAppointment(id);
  await prisma.appointment.delete({ where: { id } });
  revalidatePath("/appointments");
  revalidatePath("/");
  return { ok: true as const };
}
