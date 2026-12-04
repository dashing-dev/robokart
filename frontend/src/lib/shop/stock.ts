import type { Product } from "@/lib/api/types/products";

/**
 * Display helpers only. The backend is authoritative for stock and re-checks it at checkout
 * (brief §5.5). These decide what the UI offers, never whether an order is accepted.
 */

const LABELS: Record<string, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
  backorder: "On backorder",
  preorder: "Pre-order",
};

export function stockLabel(status: string): string {
  return LABELS[status] ?? status.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export function isPurchasable(
  product: Pick<Product, "stock_status" | "available_quantity">,
): boolean {
  return product.stock_status !== "out_of_stock" && product.available_quantity !== 0;
}

/** Largest quantity the UI will offer. Falls back to the cart-wide limit. */
export function maxOrderable(
  product: Pick<Product, "available_quantity">,
  cartLimit: number,
): number {
  const available = product.available_quantity;
  return Number.isFinite(available) && available > 0 ? Math.min(available, cartLimit) : cartLimit;
}
