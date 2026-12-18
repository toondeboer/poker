import { describe, expect, it } from "vitest";
import { alertsToCancelOnReturn } from "./roundEndAlerts";

const series = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    id: `alert-${from + i}`,
    sequenceNumber: from + i,
  }));

describe("alertsToCancelOnReturn", () => {
  it("keeps the whole series while the round is still running", () => {
    expect(alertsToCancelOnReturn(series(1, 38))).toEqual([]);
  });

  it("cancels what is left once the first alert has gone off", () => {
    expect(alertsToCancelOnReturn(series(36, 38))).toEqual([
      "alert-36",
      "alert-37",
      "alert-38",
    ]);
  });

  it("does not depend on the order iOS lists them in", () => {
    expect(alertsToCancelOnReturn(series(1, 5).reverse())).toEqual([]);
  });

  it("leaves other notifications alone", () => {
    const other = { id: "something-else" };
    expect(alertsToCancelOnReturn([other, ...series(38, 38)])).toEqual([
      "alert-38",
    ]);
  });

  it("has nothing to cancel when nothing is scheduled", () => {
    expect(alertsToCancelOnReturn([])).toEqual([]);
  });
});
