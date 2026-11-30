import { describe, expect, it } from "vitest";
import { hoursUntilMidnight, isAnniversaryDate, zonedDateKey } from "./format";

const JAKARTA = "Asia/Jakarta";

describe("zonedDateKey", () => {
  it("reads the calendar day in the shared zone, not UTC", () => {
    const instant = new Date("2026-11-30T18:30:00Z");
    expect(zonedDateKey(instant, JAKARTA)).toBe("2026-12-01");
    expect(zonedDateKey(instant, "UTC")).toBe("2026-11-30");
  });

  it("pads a single-digit month and day", () => {
    expect(zonedDateKey(new Date("2026-01-05T03:00:00Z"), JAKARTA)).toBe("2026-01-05");
  });
});

describe("hoursUntilMidnight", () => {
  it("counts the whole afternoon down to midnight", () => {
    // 12:00 in Jakarta, so twelve hours of the day are left.
    expect(hoursUntilMidnight(new Date("2026-11-30T05:00:00Z"), JAKARTA)).toBe(12);
  });

  it("never reports less than one hour", () => {
    // 23:59 in Jakarta.
    expect(hoursUntilMidnight(new Date("2026-11-30T16:59:00Z"), JAKARTA)).toBe(1);
  });

  it("resets to a full day at midnight", () => {
    expect(hoursUntilMidnight(new Date("2026-11-30T17:00:00Z"), JAKARTA)).toBe(24);
  });
});

describe("isAnniversaryDate", () => {
  const start = { month: 8, day: 28 };

  it("is true on the same month and day in a later year", () => {
    expect(isAnniversaryDate({ month: 8, day: 28 }, start)).toBe(true);
  });

  it("is false the day before and the day after", () => {
    expect(isAnniversaryDate({ month: 8, day: 27 }, start)).toBe(false);
    expect(isAnniversaryDate({ month: 8, day: 29 }, start)).toBe(false);
  });

  it("ignores the year, so the countdown cannot roll past the day", () => {
    // The bug this guards: the day itself read as "365 days away".
    expect(isAnniversaryDate({ month: 8, day: 28 }, { month: 8, day: 28 })).toBe(true);
  });
});
