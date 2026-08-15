"use server";

import { revalidatePath } from "next/cache";
import { processDueReminders } from "@/lib/reminders";

export async function runRemindersNow() {
  const sent = await processDueReminders();
  revalidatePath("/reminders");
  return { ok: true as const, sent };
}
