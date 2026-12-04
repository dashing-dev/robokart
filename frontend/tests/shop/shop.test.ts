import { describe, expect, it } from "vitest";
import { estimateLineTotal, estimateSum } from "@/lib/format/money";
import { isValidSlug, parseShopParams, shopHref } from "@/lib/shop/query";
import { pickReference } from "@/lib/shop/receipt";
import { isPurchasable, maxOrderable, stockLabel } from "@/lib/shop/stock";

describe("estimate helpers", () => {
  it("multiplies and sums exactly (no float drift)", () => {
    expect(estimateLineTotal("0.10", 3)).toBe("0.30");
    expect(estimateLineTotal("1999.50", 2)).toBe("3999.00");
    expect(estimateSum(["0.10", "0.20"])).toBe("0.30");
    expect(estimateSum([])).toBe("0.00");
  });
  it("returns null for non-decimal input", () => {
    expect(estimateLineTotal("abc", 2)).toBeNull();
    expect(estimateLineTotal("1.00", -1)).toBeNull();
    expect(estimateSum(["1.00", "x"])).toBeNull();
  });
});

describe("parseShopParams / shopHref", () => {
  it("whitelists sort and bounds page", () => {
    expect(parseShopParams({ sort: "evil", page: "-3", q: " arduino " })).toEqual({
      q: "arduino",
      sort: "",
      page: 1,
    });
    expect(parseShopParams({ sort: "price_asc", page: "2" })).toMatchObject({
      sort: "price_asc",
      page: 2,
    });
  });
  it("omits defaults from URLs", () => {
    expect(shopHref("/shop", {})).toBe("/shop");
    expect(shopHref("/shop", { q: "a b", page: 2 })).toBe("/shop?q=a+b&page=2");
  });
  it("validates slugs", () => {
    expect(isValidSlug("uno-r3")).toBe(true);
    expect(isValidSlug("../x")).toBe(false);
  });
});

describe("stock helpers", () => {
  it("decides purchasability and max", () => {
    expect(isPurchasable({ stock_status: "out_of_stock", available_quantity: 5 })).toBe(false);
    expect(isPurchasable({ stock_status: "in_stock", available_quantity: 0 })).toBe(false);
    expect(isPurchasable({ stock_status: "in_stock", available_quantity: 4 })).toBe(true);
    expect(maxOrderable({ available_quantity: 4 }, 99)).toBe(4);
    expect(maxOrderable({ available_quantity: 500 }, 99)).toBe(99);
    expect(stockLabel("low_stock")).toBe("Low stock");
  });
});

describe("pickReference", () => {
  it("reads a reference defensively", () => {
    expect(pickReference({ order_number: " RK-1 " })).toBe("RK-1");
    expect(pickReference({ id: 42 })).toBe("42");
    expect(pickReference({ foo: "bar" })).toBeNull();
    expect(pickReference(undefined)).toBeNull();
  });
});
