import { describe, expect, it } from "vitest";
import { assertCents, formatCents, parseCents } from "./money";

describe("parseCents", () => {
  it.each([
    ["12", 1200],
    ["12.5", 1250],
    ["12,50", 1250],
    ["0.01", 1],
    [" 720.00 ", 72000],
  ])("parses %j as %i cents", (input, expected) => {
    expect(parseCents(input)).toBe(expected);
  });

  it.each(["", "-1", "1.234", "abc", "1e3"])("rejects %j", (input) => {
    expect(() => parseCents(input)).toThrow("Invalid amount");
  });
});

describe("formatCents", () => {
  it("formats euros", () => {
    expect(formatCents(5000)).toBe("€50.00");
    expect(formatCents(-12000)).toBe("-€120.00");
  });
});

describe("assertCents", () => {
  it("rejects fractional and negative values", () => {
    expect(() => assertCents(1.5)).toThrow();
    expect(() => assertCents(-1)).toThrow();
    expect(() => assertCents(-1, { allowNegative: true })).not.toThrow();
  });
});
