import type { MoneyString } from "@/lib/api/types/common";

const nprFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "NPR",
  currencyDisplay: "code",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Display-only formatting of a backend decimal string, e.g. "650.00" -> "NPR 650.00".
 * Intl accepts decimal strings, so the amount is never converted to a float in our code.
 * Do NOT do arithmetic on money in the frontend. Totals come from the backend.
 */
export function formatNpr(amount: MoneyString): string {
  if (!/^-?\d+(\.\d+)?$/.test(amount)) return amount;
  return nprFormatter.format(amount as unknown as number).replace(/ /g, " ");
}

/**
 * ESTIMATE-ONLY decimal helpers for showing a cart estimate. They use BigInt on the decimal
 * digits (no floating point). The result is NEVER authoritative and is never sent to the
 * backend: the order total is calculated by the backend when the order is placed.
 */
const DECIMAL = /^(\d+)(?:\.(\d+))?$/;

function parseDecimal(value: string): { units: bigint; scale: number } | null {
  const match = DECIMAL.exec(value.trim());
  if (!match) return null;
  const whole = match[1] ?? "0";
  const fraction = match[2] ?? "";
  return { units: BigInt(whole + fraction), scale: fraction.length };
}

function toDecimalString(units: bigint, scale: number): string {
  const digits = units.toString().padStart(scale + 1, "0");
  const whole = digits.slice(0, digits.length - scale);
  const fraction = digits.slice(digits.length - scale);
  const padded = fraction.padEnd(2, "0");
  return scale === 0 ? `${whole}.00` : `${whole}.${padded}`;
}

/** price x quantity as a decimal string, or null if the price is not a plain decimal. */
export function estimateLineTotal(price: MoneyString, quantity: number): string | null {
  const parsed = parseDecimal(price);
  if (!parsed || !Number.isInteger(quantity) || quantity < 0) return null;
  return toDecimalString(parsed.units * BigInt(quantity), parsed.scale);
}

/** Sum of decimal strings, or null if any value is not a plain decimal. */
export function estimateSum(amounts: MoneyString[]): string | null {
  const parsed = amounts.map(parseDecimal);
  if (parsed.some((p) => p === null)) return null;
  const scale = Math.max(2, ...parsed.map((p) => p?.scale ?? 0));
  let total = 0n;
  for (const p of parsed) {
    if (!p) return null;
    total += p.units * 10n ** BigInt(scale - p.scale);
  }
  return toDecimalString(total, scale);
}
