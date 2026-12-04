import { describe, expect, it } from "vitest";
import {
  MAX_LINE_QUANTITY,
  addToLines,
  countItems,
  removeLine,
  sanitizeLines,
  setLineQuantity,
} from "@/lib/cart/lines";

const a = { productId: "1", slug: "a", quantity: 2 };

describe("sanitizeLines", () => {
  it("rejects non-arrays and bad entries", () => {
    expect(sanitizeLines(null)).toEqual([]);
    expect(sanitizeLines("x")).toEqual([]);
    expect(
      sanitizeLines([null, { productId: 1 }, { productId: "p", slug: "s", quantity: 0 }, a]),
    ).toEqual([a]);
  });
  it("dedupes by product id and clamps quantity", () => {
    const out = sanitizeLines([
      { productId: "1", slug: "a", quantity: 500 },
      { productId: "1", slug: "a", quantity: 1 },
    ]);
    expect(out).toEqual([{ productId: "1", slug: "a", quantity: MAX_LINE_QUANTITY }]);
  });
  it("drops stored extras such as prices", () => {
    const out = sanitizeLines([{ ...a, price: "1.00" }]);
    expect(out[0]).toEqual(a);
  });
});

describe("cart operations", () => {
  it("adds and merges quantities", () => {
    const merged = addToLines([a], { productId: "1", slug: "a", quantity: 3 });
    expect(merged).toEqual([{ ...a, quantity: 5 }]);
    expect(addToLines([a], { productId: "2", slug: "b", quantity: 1 })).toHaveLength(2);
  });
  it("caps merged quantity", () => {
    expect(addToLines([a], { productId: "1", slug: "a", quantity: 200 })[0]?.quantity).toBe(
      MAX_LINE_QUANTITY,
    );
  });
  it("sets, removes and counts", () => {
    expect(setLineQuantity([a], "1", 7)[0]?.quantity).toBe(7);
    expect(setLineQuantity([a], "1", 0)).toEqual([]);
    expect(removeLine([a], "1")).toEqual([]);
    expect(countItems([a, { productId: "2", slug: "b", quantity: 3 }])).toBe(5);
  });
});
