import { z } from "zod";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
/** Weekly opening hours: outside [start, end) on listed days (0 = Sunday) the TV is in standby. end < start spans midnight. */
export const powerScheduleSchema = z.object({ enabled: z.boolean(), timezone: z.string().min(1).max(64), start: time, end: time, days: z.array(z.number().int().min(0).max(6)).max(7) });
export const powerOverrideSchema = z.enum(["standby", "awake"]);
export const powerSchema = z.object({ override: powerOverrideSchema.nullable().optional().catch(null), schedule: powerScheduleSchema.nullable().optional().catch(null) });
export type PowerSchedule = z.infer<typeof powerScheduleSchema>;
export type PowerOverride = z.infer<typeof powerOverrideSchema>;
export type Power = z.infer<typeof powerSchema>;

export const DEFAULT_POWER_SCHEDULE: Omit<PowerSchedule, "timezone"> = { enabled: false, start: "08:00", end: "20:00", days: [1, 2, 3, 4, 5, 6] };
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function localParts(at: number, timezone: string) {
  let parts: Intl.DateTimeFormatPart[];
  try { parts = new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at); }
  catch { parts = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at); }
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  return { day: Math.max(0, DAYS.indexOf(get("weekday"))), minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}
const toMinutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));

/** True when the schedule says the screen should be on at `at`. */
export function scheduleIsOn(schedule: PowerSchedule, at: number) {
  const { day, minutes } = localParts(at, schedule.timezone);
  const start = toMinutes(schedule.start), end = toMinutes(schedule.end);
  if (start === end) return schedule.days.includes(day);
  if (start < end) return schedule.days.includes(day) && minutes >= start && minutes < end;
  // Overnight range: evening part belongs to today, early-morning part to the previous day.
  return (schedule.days.includes(day) && minutes >= start) || (schedule.days.includes((day + 6) % 7) && minutes < end);
}

/** Manual override wins; otherwise an enabled schedule decides; otherwise the screen stays on. */
export function isStandby(power: Power | null | undefined, at: number) {
  if (power?.override === "standby") return true;
  if (power?.override === "awake") return false;
  return Boolean(power?.schedule?.enabled && !scheduleIsOn(power.schedule, at));
}
