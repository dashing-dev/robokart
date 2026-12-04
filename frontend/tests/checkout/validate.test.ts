import { describe, expect, it } from "vitest";
import { emptyCheckoutValues, validateCheckout } from "@/lib/checkout/validate";

describe("validateCheckout", () => {
  it("flags every required field when empty", () => {
    const errors = validateCheckout(emptyCheckoutValues());
    expect(Object.keys(errors).sort()).toEqual([
      "customer.email",
      "customer.name",
      "customer.phone",
      "delivery_address.address_line",
      "delivery_address.city",
      "delivery_address.district",
      "delivery_address.province",
    ]);
  });
  it("accepts a complete valid form", () => {
    expect(
      validateCheckout({
        name: "Sita Rai",
        email: "sita@example.com",
        phone: "9843405616",
        address_line: "Imadol",
        city: "Lalitpur",
        district: "Lalitpur",
        province: "Bagmati",
        notes: "",
      }),
    ).toEqual({});
  });
  it("rejects a bad email and phone", () => {
    const errors = validateCheckout({
      ...emptyCheckoutValues(),
      email: "nope",
      phone: "12",
    });
    expect(errors["customer.email"]).toBeDefined();
    expect(errors["customer.phone"]).toBeDefined();
  });
});
