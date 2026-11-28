import { describe, expect, it } from "vitest";
import { isStandby, type PowerSchedule } from "@/lib/screen-power";

const schedule: PowerSchedule = { enabled: true, timezone: "UTC", start: "08:00", end: "20:00", days: [1, 2, 3, 4, 5, 6] };
const at = (iso: string) => Date.parse(iso);

describe("screen standby", () => {
  it("stays on when nothing is configured", () => expect(isStandby(null, at("2026-11-29T03:00:00Z"))).toBe(false));
  it("follows opening hours on open days", () => {
    expect(isStandby({ schedule }, at("2026-11-30T09:00:00Z"))).toBe(false); // Monday 09:00
    expect(isStandby({ schedule }, at("2026-11-30T21:00:00Z"))).toBe(true); // Monday 21:00
    expect(isStandby({ schedule }, at("2026-11-30T07:59:00Z"))).toBe(true);
  });
  it("sleeps all day on closed days", () => expect(isStandby({ schedule }, at("2026-11-29T12:00:00Z"))).toBe(true)); // Sunday
  it("ignores a disabled schedule", () => expect(isStandby({ schedule: { ...schedule, enabled: false } }, at("2026-11-29T12:00:00Z"))).toBe(false));
  it("manual standby and wake override the schedule", () => {
    expect(isStandby({ override: "standby", schedule }, at("2026-11-30T09:00:00Z"))).toBe(true);
    expect(isStandby({ override: "awake", schedule }, at("2026-11-29T12:00:00Z"))).toBe(false);
  });
  it("handles overnight ranges", () => {
    const night: PowerSchedule = { ...schedule, start: "18:00", end: "02:00", days: [5] }; // Friday evening
    expect(isStandby({ schedule: night }, at("2026-11-27T23:00:00Z"))).toBe(false); // Friday 23:00
    expect(isStandby({ schedule: night }, at("2026-11-28T01:00:00Z"))).toBe(false); // Saturday 01:00
    expect(isStandby({ schedule: night }, at("2026-11-28T03:00:00Z"))).toBe(true);
  });
  it("uses the schedule timezone", () => {
    expect(isStandby({ schedule: { ...schedule, timezone: "Asia/Tokyo" } }, at("2026-11-30T01:00:00Z"))).toBe(false); // 10:00 Tokyo Monday
  });
});
