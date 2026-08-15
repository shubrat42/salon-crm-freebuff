import { NextResponse } from "next/server";
import { processDueReminders } from "@/lib/reminders";

/**
 * Endpoint for external schedulers (Vercel Cron, cron-job.org, UptimeRobot…)
 * to trigger reminder processing.
 *
 * GET /api/cron/reminders?token=YOUR_CRON_TOKEN
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");
  if (process.env.CRON_TOKEN && token !== process.env.CRON_TOKEN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sent = await processDueReminders();
  return NextResponse.json({ ok: true, sent });
}

export async function POST(req: Request) {
  return GET(req);
}
