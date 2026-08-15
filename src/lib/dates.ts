import { format } from "date-fns-tz";
import { addDays } from "date-fns";

/**
 * Timezone strategy (kept deliberately simple for an internal, single-location
 * tool): appointment start times are stored as *wall-clock* times encoded in
 * UTC — i.e. an appointment at 10:00 AM is stored as 10:00 UTC and displayed
 * with `fmtWall`. This makes scheduling completely independent of the server's
 * timezone. Real timestamps (createdAt etc.) are displayed in IST via `fmtIST`.
 */
export const WALL_TZ = "UTC";
export const IST_TZ = "Asia/Kolkata";

/** Build a Date from local wall-clock values (salon time). */
export function wallDate(
  year: number,
  month: number, // 1-12
  day: number,
  hour = 0,
  minute = 0
): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute));
}

/** Display an appointment wall-clock time, e.g. "14 Aug, 10:00 AM". */
export function fmtWall(d: Date, pattern = "dd MMM, hh:mm a"): string {
  return format(d, pattern, { timeZone: WALL_TZ });
}

/** Display a real timestamp in IST, e.g. "14 Aug 2026, 10:00 AM". */
export function fmtIST(d: Date, pattern = "dd MMM yyyy, hh:mm a"): string {
  return format(d, pattern, { timeZone: IST_TZ });
}

/** Start of "today" (midnight) in wall-clock terms. */
export function todayStart(): Date {
  const now = new Date();
  const wall = format(now, "yyyy-MM-dd", { timeZone: WALL_TZ });
  const [y, m, d] = wall.split("-").map(Number);
  return wallDate(y, m, d);
}

/** End of "today" (exclusive). */
export function todayEnd(): Date {
  return addDays(todayStart(), 1);
}

/** End (exclusive) of the given wall-clock day. */
export function dayEnd(day: Date): Date {
  return addDays(day, 1);
}

/** "yyyy-MM-dd" of a wall-clock date, for <input type="date"> values. */
export function toInputDate(d: Date): string {
  return format(d, "yyyy-MM-dd", { timeZone: WALL_TZ });
}

/** "HH:mm" of a wall-clock time, for <input type="time"> values. */
export function toInputTime(d: Date): string {
  return format(d, "HH:mm", { timeZone: WALL_TZ });
}

/** Parse a "yyyy-MM-dd" + "HH:mm" pair into a wall-clock Date. */
export function fromInputs(date: string, time: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return wallDate(y, m, d, hh, mm);
}

/** "Today" as an input-date string. */
export function todayInputDate(): string {
  return toInputDate(new Date());
}
