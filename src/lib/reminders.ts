import { prisma } from "@/lib/prisma";
import { fmtWall } from "@/lib/dates";

/**
 * Reminder engine.
 *
 * Delivery is pluggable: set WHATSAPP_API_URL / SMS_API_URL (+ token) in .env
 * to point at any provider (Interakt, AiSensy, WhatsApp Business API via
 * Twilio, MSG91, etc.). When no URL is configured, reminders are logged to the
 * console so the feature works out of the box in development.
 */

export const REMINDER_HOURS_BEFORE = Number(process.env.REMINDER_HOURS_BEFORE ?? 24);

/** Schedule a reminder for an appointment (no-op for past appointments). */
export async function scheduleReminderForAppointment(
  appointmentId: number,
  startAt: Date,
  channel: "WHATSAPP" | "SMS" | "EMAIL" = "WHATSAPP"
) {
  const scheduledFor = new Date(startAt.getTime() - REMINDER_HOURS_BEFORE * 60 * 60 * 1000);
  if (scheduledFor.getTime() <= Date.now()) return null;
  return prisma.reminder.create({
    data: { appointmentId, channel, scheduledFor, status: "SCHEDULED" },
  });
}

/** Cancel all pending reminders for an appointment. */
export async function cancelRemindersForAppointment(appointmentId: number) {
  return prisma.reminder.updateMany({
    where: { appointmentId, status: "SCHEDULED" },
    data: { status: "CANCELLED" },
  });
}

function buildMessage(
  clientName: string,
  salonName: string,
  startAt: Date,
  services: string[]
): string {
  const when = fmtWall(startAt, "EEEE, dd MMM yyyy at hh:mm a");
  const svc = services.length ? ` (${services.join(", ")})` : "";
  return `Hi ${clientName}! This is a friendly reminder from ${salonName} about your appointment${svc} on ${when}. We look forward to seeing you. To reschedule or cancel, please call us.`;
}

async function deliver(
  channel: "WHATSAPP" | "SMS" | "EMAIL",
  to: string,
  body: string
): Promise<boolean> {
  const url = channel === "WHATSAPP" ? process.env.WHATSAPP_API_URL : process.env.SMS_API_URL;
  const token =
    channel === "WHATSAPP" ? process.env.WHATSAPP_API_TOKEN : process.env.SMS_API_KEY;

  if (!url) {
    // No provider configured — dry run.
    console.log(`[reminder:${channel}] to=${to} :: ${body}`);
    return true;
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ to, message: body, channel }),
    });
    return res.ok;
  } catch (err) {
    console.error("Reminder delivery failed:", err);
    return false;
  }
}

/**
 * Process all due reminders (SCHEDULED + scheduledFor <= now).
 * Call this from the app shell on each request (cheap, idempotent — status
 * flips to SENT/FAILED so nothing is sent twice) and/or from /api/cron/reminders.
 */
export async function processDueReminders(): Promise<number> {
  const due = await prisma.reminder.findMany({
    where: { status: "SCHEDULED", scheduledFor: { lte: new Date() } },
    include: {
      appointment: {
        include: { client: true, services: true },
      },
    },
    take: 50,
  });

  const salon = await prisma.salon.findFirst();

  let sent = 0;
  for (const reminder of due) {
    const { appointment } = reminder;
    const to = appointment.client.phone;
    if (!to) {
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: { status: "FAILED", error: "Client has no phone number" },
      });
      continue;
    }
    const body = buildMessage(
      appointment.client.name,
      salon?.name ?? "our salon",
      appointment.startAt,
      appointment.services.map((s) => s.name)
    );
    const ok = await deliver(reminder.channel, to, body);
    await prisma.reminder.update({
      where: { id: reminder.id },
      data: ok
        ? { status: "SENT", sentAt: new Date() }
        : { status: "FAILED", error: "Provider rejected request" },
    });
    if (ok) sent++;
  }
  return sent;
}
