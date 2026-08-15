import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { fmtIST, fmtWall } from "@/lib/dates";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { BellRing, CheckCircle2, XCircle, Clock } from "lucide-react";
import { REMINDER_HOURS_BEFORE } from "@/lib/reminders";
import { runRemindersNow } from "@/lib/actions/reminders";
import RunRemindersButton from "@/components/reminders/RunRemindersButton";

export const dynamic = "force-dynamic";

export const metadata = { title: "Reminders — Salon CRM" };

export default async function RemindersPage() {
  const [counts, reminders, salon] = await Promise.all([
    prisma.reminder.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.reminder.findMany({
      include: { appointment: { include: { client: true } } },
      orderBy: { scheduledFor: "desc" },
      take: 20,
    }),
    prisma.salon.findFirst(),
  ]);

  const byStatus = Object.fromEntries(counts.map((c) => [c.status, c._count._all]));
  const providerConfigured = Boolean(process.env.WHATSAPP_API_URL || process.env.SMS_API_URL);

  return (
    <div>
      <PageHeader
        title="Reminders"
        subtitle={
          providerConfigured
            ? "Delivered via your configured WhatsApp/SMS provider"
            : "No provider configured — reminders are logged (dry run)"
        }
        actions={<RunRemindersButton action={runRemindersNow} />}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Scheduled" value={String(byStatus.SCHEDULED ?? 0)} hint={`Sent ${REMINDER_HOURS_BEFORE}h before the appointment`} icon={<Clock className="h-5 w-5" />} tone="sky" />
        <StatCard label="Sent" value={String(byStatus.SENT ?? 0)} icon={<CheckCircle2 className="h-5 w-5" />} tone="emerald" />
        <StatCard label="Failed" value={String(byStatus.FAILED ?? 0)} icon={<XCircle className="h-5 w-5" />} tone="red" />
        <StatCard label="Channel" value={providerConfigured ? "Live" : "Dry run"} hint="WhatsApp · SMS · Email" icon={<BellRing className="h-5 w-5" />} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title="Reminder log">
          {reminders.length === 0 ? (
            <EmptyState title="No reminders yet" hint="Reminders are created when appointments are booked or confirmed." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {reminders.map((r) => (
                <li key={r.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-800">
                      {r.appointment.client.name}
                    </p>
                    <p className="text-[11px] text-stone-400">
                      Appt {fmtWall(r.appointment.startAt, "dd MMM, hh:mm a")} · scheduled{" "}
                      {fmtIST(r.scheduledFor, "dd MMM, hh:mm a")}
                    </p>
                    {r.error && <p className="text-[11px] text-red-500">{r.error}</p>}
                  </div>
                  <div className="text-right">
                    <Badge
                      tone={
                        r.status === "SENT"
                          ? "emerald"
                          : r.status === "FAILED"
                            ? "red"
                            : r.status === "CANCELLED"
                              ? "stone"
                              : "sky"
                      }
                    >
                      {r.status.toLowerCase()}
                    </Badge>
                    <p className="mt-0.5 text-[10px] uppercase text-stone-400">{r.channel.toLowerCase()}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="How it works" className="lg:col-span-2">
          <div className="space-y-4 p-5 text-sm text-stone-600">
            <div>
              <h3 className="font-semibold text-stone-800">1. Scheduling</h3>
              <p className="mt-1">
                A reminder is created automatically when an appointment is booked or confirmed,
                scheduled {REMINDER_HOURS_BEFORE} hours before the appointment. Cancelling or
                marking a no-show cancels pending reminders.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-stone-800">2. Delivery</h3>
              <p className="mt-1">
                Due reminders are processed on every page load and via{" "}
                <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs">GET /api/cron/reminders</code>{" "}
                — point a cron service (Vercel Cron, cron-job.org) at it. Messages go to the
                client&apos;s WhatsApp number via your provider.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-stone-800">3. Connect a provider</h3>
              <p className="mt-1">
                Set <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs">WHATSAPP_API_URL</code> and{" "}
                <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs">WHATSAPP_API_TOKEN</code> in{" "}
                <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs">.env</code> to send real
                WhatsApp messages (Interakt, AiSensy, Twilio…). Without them, reminders are logged to
                the console so you can test the flow.
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-4 text-xs text-amber-800">
              <p className="font-semibold">Salon WhatsApp: {salon?.whatsappNumber ?? "not set"}</p>
              <p className="mt-1">
                Set your WhatsApp number in{" "}
                <Link href="/settings" className="font-semibold underline">
                  Settings
                </Link>{" "}
                so it appears in reminder messages.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
