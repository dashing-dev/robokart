import type { OrderReceipt } from "@/lib/api/types/orders";

/**
 * The order response schema is not defined yet (API_CONTRACT R3), so the confirmation view reads
 * a reference only if the response happens to contain one of these keys as a string or number.
 * This is tolerant display logic, not an assumption about the contract. Replace once the schema exists.
 */
const REFERENCE_KEYS = ["order_number", "number", "reference", "id"] as const;

export function pickReference(receipt: OrderReceipt | undefined): string | null {
  if (!receipt) return null;
  for (const key of REFERENCE_KEYS) {
    const value = receipt[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return null;
}
