import { describe, expect, it } from "vitest";
import { proposeInstalments } from "./schedule";

describe("proposeInstalments", () => {
  it("splits what is left into equal instalments on fixed dates", () => {
    expect(proposeInstalments(7000, 2, "2027-01-15", 30)).toEqual([
      { dueDate: "2027-01-15", cents: 3500 },
      { dueDate: "2027-02-14", cents: 3500 },
    ]);
  });

  it("gives leftover cents to the first instalments and always adds up", () => {
    const parts = proposeInstalments(7000, 3, "2027-12-31", 7);
    expect(parts.map((p) => p.cents)).toEqual([2334, 2333, 2333]);
    expect(parts.map((p) => p.dueDate)).toEqual(["2027-12-31", "2028-01-07", "2028-01-14"]);
  });

  it("refuses nothing to pay, bad counts, intervals and dates", () => {
    expect(() => proposeInstalments(0, 2, "2027-01-15", 30)).toThrow();
    expect(() => proposeInstalments(7000, 0, "2027-01-15", 30)).toThrow();
    expect(() => proposeInstalments(7000, 13, "2027-01-15", 30)).toThrow();
    expect(() => proposeInstalments(7000, 2, "2027-01-15", 0)).toThrow();
    expect(() => proposeInstalments(7000, 2, "15/01/2027", 30)).toThrow();
    expect(() => proposeInstalments(7000, 2, "2027-02-30", 30)).toThrow();
    expect(() => proposeInstalments(2, 3, "2027-01-15", 30)).toThrow();
  });
});
