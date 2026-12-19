import { describe, it, expect } from "vitest";
import { formatDay, formatTime } from "./format";

describe("formatTime", () => {
  it("zero-pads minutes and seconds as MM:SS", () => {
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(5)).toBe("00:05");
    expect(formatTime(65)).toBe("01:05");
    expect(formatTime(600)).toBe("10:00");
    expect(formatTime(3599)).toBe("59:59");
  });

  it("does not roll minutes over into hours", () => {
    expect(formatTime(3600)).toBe("60:00");
  });
});

describe("formatDay", () => {
  // Built from local parts, so these hold in any time zone the tests run in.
  const local = (y: number, m: number, d: number, h = 12) =>
    new Date(y, m, d, h).getTime();

  it("spells the month, so the day and month cannot be swapped", () => {
    expect(formatDay(local(2026, 8, 3))).toBe("3 Sep 2026");
    expect(formatDay(local(2026, 11, 18))).toBe("18 Dec 2026");
    expect(formatDay(local(2027, 0, 1))).toBe("1 Jan 2027");
  });

  it("uses the phone's own calendar day, late in the evening too", () => {
    expect(formatDay(local(2026, 11, 31, 23))).toBe("31 Dec 2026");
    expect(formatDay(local(2026, 0, 1, 0))).toBe("1 Jan 2026");
  });
});
