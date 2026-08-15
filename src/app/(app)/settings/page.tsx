import { prisma } from "@/lib/prisma";
import { Card, PageHeader } from "@/components/ui";
import SalonSettingsForm from "@/components/settings/SalonSettingsForm";
import { REMINDER_HOURS_BEFORE } from "@/lib/reminders";

export const dynamic = "force-dynamic";

export const metadata = { title: "Settings — Salon CRM" };

export default async function SettingsPage() {
  const salon = await prisma.salon.findFirst();

  const remindersConfigured = Boolean(process.env.WHATSAPP_API_URL || process.env.SMS_API_URL);
  const cronUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/api/cron/reminders`;

  return (
    <div>
      <PageHeader title="Settings" subtitle="Your salon profile & system configuration" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title="Salon profile" className="lg:col-span-2">
          <div className="p-5">
            <SalonSettingsForm salon={salon} />
          </div>
        </Card>

        <Card title="System status">
          <div className="space-y-3 p-5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-stone-600">Database</span>
              <span className="font-semibold text-emerald-600">Connected</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-stone-600">Reminder channel</span>
              <span className={`font-semibold ${remindersConfigured ? "text-emerald-600" : "text-amber-600"}`}>
                {remindersConfigured ? "Configured" : "Dry run"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-stone-600">Reminder lead time</span>
              <span className="font-semibold text-stone-800">{REMINDER_HOURS_BEFORE}h before</span>
            </div>
            <div className="border-t border-stone-100 pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                Cron endpoint
              </p>
              <code className="mt-1 block break-all rounded-lg bg-stone-50 px-2 py-1.5 text-[11px] text-stone-600">
                {cronUrl}
              </code>
              <p className="mt-1.5 text-[11px] text-stone-400">
                Point a scheduler at this URL (optionally with ?token=CRON_TOKEN) to send reminders
                even when nobody opens the app.
              </p>
            </div>
            <div className="border-t border-stone-100 pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                Default login
              </p>
              <p className="mt-1 text-[11px] text-stone-500">
                Seeded admin: <code className="rounded bg-stone-50 px-1">owner@yoursalon.in</code> /{" "}
                <code className="rounded bg-stone-50 px-1">admin123</code> — change it in Staff!
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
