/**
 * Cart line logic (pure, no storage, no React).
 *
 * The cart stores ONLY identifiers and quantities. It never stores prices, totals, names or
 * stock, so nothing price-related can be tampered with or go stale in the browser. Display data
 * is fetched from the API whenever the cart is shown. The slug is kept only so the product can
 * be fetched (no multi-product endpoint exists yet, API_CONTRACT R2).
 */

export interface CartLine {
  productId: string;
  slug: string;
  quantity: number;
}

export const MAX_LINE_QUANTITY = 99;
export const MAX_LINES = 50;

const clamp = (n: number) => Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(n)));

/** Validate untrusted stored data (localStorage can be edited or corrupted). */
export function sanitizeLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: CartLine[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const { productId, slug, quantity } = item as Record<string, unknown>;
    if (typeof productId !== "string" || !productId || productId.length > 100) continue;
    if (typeof slug !== "string" || !slug || slug.length > 120) continue;
    if (typeof quantity !== "number" || !Number.isFinite(quantity) || quantity < 1) continue;
    if (seen.has(productId)) continue;
    seen.add(productId);
    out.push({ productId, slug, quantity: clamp(quantity) });
    if (out.length >= MAX_LINES) break;
  }
  return out;
}

export function addToLines(lines: CartLine[], line: CartLine): CartLine[] {
  const existing = lines.find((l) => l.productId === line.productId);
  if (existing) {
    return lines.map((l) =>
      l.productId === line.productId
        ? { ...l, slug: line.slug, quantity: clamp(l.quantity + line.quantity) }
        : l,
    );
  }
  if (lines.length >= MAX_LINES) return lines;
  return [...lines, { ...line, quantity: clamp(line.quantity) }];
}

/** Setting a quantity below 1 removes the line. */
export function setLineQuantity(
  lines: CartLine[],
  productId: string,
  quantity: number,
): CartLine[] {
  if (!Number.isFinite(quantity) || quantity < 1) return removeLine(lines, productId);
  return lines.map((l) => (l.productId === productId ? { ...l, quantity: clamp(quantity) } : l));
}

export function removeLine(lines: CartLine[], productId: string): CartLine[] {
  return lines.filter((l) => l.productId !== productId);
}

export function countItems(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}
