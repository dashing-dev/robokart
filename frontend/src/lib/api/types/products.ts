import type { MediaImage, MoneyString } from "./common";

// UNVERIFIED: Product follows the illustrative example in the brief (§15) [EXAMPLE].
// Deliberately NOT assumed (API_CONTRACT R9): category, variants, compare-at/discount price, weight.
export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  short_description: string;
  description: string;
  /** Decimal string, e.g. "650.00". Never parse to float. */
  price: MoneyString;
  currency: string;
  /** e.g. "in_stock". The full set of values is unconfirmed (API_CONTRACT R4/R7). */
  stock_status: string;
  available_quantity: number;
  images: MediaImage[];
  specifications: { name: string; value: string }[];
}

// UNVERIFIED (R9): GET /categories/ has no payload or tree shape in the brief.
// Only the minimum needed to render a flat list of links is assumed.
export interface Category {
  id: string;
  name: string;
  slug: string;
}
