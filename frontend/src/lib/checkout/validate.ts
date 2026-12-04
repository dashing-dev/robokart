/**
 * UX-level checkout validation. The backend re-validates everything and is authoritative.
 * Error keys mirror the proposed request shape: "customer.name", "delivery_address.city", ...
 */
export interface CheckoutValues {
  name: string;
  email: string;
  phone: string;
  address_line: string;
  city: string;
  district: string;
  province: string;
  notes: string;
}

export type CheckoutErrors = Record<string, string[]>;

export const PROVINCE_SUGGESTIONS = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim",
] as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s\-()]{7,20}$/;

export function emptyCheckoutValues(): CheckoutValues {
  return {
    name: "",
    email: "",
    phone: "",
    address_line: "",
    city: "",
    district: "",
    province: "",
    notes: "",
  };
}

export function validateCheckout(values: CheckoutValues): CheckoutErrors {
  const errors: CheckoutErrors = {};
  const add = (key: string, message: string) => {
    (errors[key] ??= []).push(message);
  };

  const name = values.name.trim();
  if (!name) add("customer.name", "Enter your full name.");
  else if (name.length > 100) add("customer.name", "Keep your name under 100 characters.");

  const email = values.email.trim();
  if (!email) add("customer.email", "Enter your email address.");
  else if (!EMAIL.test(email))
    add("customer.email", "Enter a valid email address, like name@example.com.");

  const phone = values.phone.trim();
  if (!phone) add("customer.phone", "Enter a phone number we can reach you on.");
  else if (!PHONE.test(phone)) add("customer.phone", "Enter a valid phone number.");

  if (!values.address_line.trim())
    add("delivery_address.address_line", "Enter the delivery address.");
  if (!values.city.trim()) add("delivery_address.city", "Enter the city.");
  if (!values.district.trim()) add("delivery_address.district", "Enter the district.");
  if (!values.province.trim()) add("delivery_address.province", "Enter the province.");
  if (values.notes.trim().length > 500)
    add("delivery_address.notes", "Keep notes under 500 characters.");

  return errors;
}
