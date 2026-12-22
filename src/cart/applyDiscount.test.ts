import { describe, it, expect } from "vitest";
import { applyDiscounts, Discount, DiscountError } from "./applyDiscount";

const catalog: Discount[] = [
  { code: "EID10", kind: "percent", value: 10, expiresAt: "2026-12-31" },
  { code: "WELCOME", kind: "fixed", value: 25000, minTotalIqd: 100000 },
];

const midDecember = new Date("2026-12-15T12:00:00Z");

describe("applyDiscounts", () => {
  it("applies a percent code", () => {
    expect(applyDiscounts(200000, ["EID10"], catalog, midDecember)).toBe(180000);
  });

  it("applies a fixed code", () => {
    expect(applyDiscounts(200000, ["WELCOME"], catalog, midDecember)).toBe(175000);
  });

  it("rejects an unknown code", () => {
    expect(() => applyDiscounts(200000, ["FREE"], catalog, midDecember)).toThrow(
      DiscountError
    );
  });

  it("rejects an expired code", () => {
    const january = new Date("2027-01-02T12:00:00Z");
    expect(() => applyDiscounts(200000, ["EID10"], catalog, january)).toThrow(
      DiscountError
    );
  });

  it("accepts a code on its last day, up to the final second (UTC)", () => {
    const lastSecond = new Date("2026-12-31T23:59:59Z");
    expect(applyDiscounts(200000, ["EID10"], catalog, lastSecond)).toBe(180000);
  });

  it("rejects a code from the first second of the next day (UTC)", () => {
    const nextDay = new Date("2027-01-01T00:00:00Z");
    expect(() => applyDiscounts(200000, ["EID10"], catalog, nextDay)).toThrow(
      DiscountError
    );
    expect(() => applyDiscounts(200000, ["EID10"], catalog, nextDay)).toThrow(
      /EID10/
    );
  });

  it("rejects the same code entered twice", () => {
    expect(() =>
      applyDiscounts(200000, ["EID10", "EID10"], catalog, midDecember)
    ).toThrow(DiscountError);
    expect(() =>
      applyDiscounts(200000, ["EID10", "EID10"], catalog, midDecember)
    ).toThrow(/EID10/);
  });

  it("rejects the same code entered three times (does not return 145800)", () => {
    expect(() =>
      applyDiscounts(200000, ["EID10", "EID10", "EID10"], catalog, midDecember)
    ).toThrow(DiscountError);
  });

  it("still combines two different codes", () => {
    // 200000 - 10% = 180000, then - 25000 = 155000
    expect(
      applyDiscounts(200000, ["EID10", "WELCOME"], catalog, midDecember)
    ).toBe(155000);
  });

  // Test-only codes with no minimum cart, so we can push the total below zero.
  const floorCatalog: Discount[] = [
    ...catalog,
    { code: "BIGFIXED", kind: "fixed", value: 25000 },
    { code: "FIVE", kind: "fixed", value: 5 },
  ];

  it("floors the total at 0 when a fixed discount is larger than the cart", () => {
    expect(applyDiscounts(20000, ["BIGFIXED"], floorCatalog, midDecember)).toBe(0);
  });

  it("returns 0, not -0, when rounding a small negative total", () => {
    // 5 - 10% = 4.5, then - 5 = -0.5, and Math.round(-0.5) is -0
    expect(
      applyDiscounts(5, ["EID10", "FIVE"], floorCatalog, midDecember)
    ).toBe(0);
  });

  it("rejects a code when the original cart is below its minimum", () => {
    // WELCOME needs at least 100000 IQD; the cart is only 20000.
    expect(() =>
      applyDiscounts(20000, ["WELCOME"], catalog, midDecember)
    ).toThrow(DiscountError);
    expect(() =>
      applyDiscounts(20000, ["WELCOME"], catalog, midDecember)
    ).toThrow(/WELCOME/);
  });

  it("checks the minimum against the original cart, not the discounted total", () => {
    // 100000 - 10% = 90000 is below 100000, but WELCOME still applies
    // because its minimum is checked against the original 100000.
    expect(
      applyDiscounts(100000, ["EID10", "WELCOME"], catalog, midDecember)
    ).toBe(65000);
  });
});
