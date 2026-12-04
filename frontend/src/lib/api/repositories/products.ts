import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import type { Paginated } from "../types/common";
import type { Category, Product } from "../types/products";
import { isMockMode } from "@/lib/config/env";
import type { ShopSort } from "@/lib/shop/query";

export interface ProductQuery {
  q?: string;
  /** Category slug. */
  category?: string;
  sort?: ShopSort;
  page?: number;
}

/**
 * PROPOSED query parameter names (API_CONTRACT R8). The brief does not define them.
 * They follow Django REST Framework conventions (`search`, `ordering`, `page`) and the
 * `category` slug filter is an assumption. All name mapping lives here, so changing it
 * once the backend publishes its schema is a one-file edit.
 */
const ORDERING: Record<Exclude<ShopSort, "">, string> = {
  name: "name",
  price_asc: "price",
  price_desc: "-price",
};

export function toApiQuery(query: ProductQuery) {
  return {
    search: query.q || undefined,
    category: query.category || undefined,
    ordering: query.sort ? ORDERING[query.sort] : undefined,
    page: query.page && query.page > 1 ? query.page : undefined,
  };
}

export function listProducts(query: ProductQuery = {}): Promise<Result<Paginated<Product>>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockProducts(query)));
  }
  return settle(
    apiRequest<Paginated<Product>>(endpoints.products, {
      query: toApiQuery(query),
      revalidate: 60,
      tags: ["products"],
    }),
  );
}

/**
 * `fresh: true` bypasses caching. Used by the cart and checkout so that price and stock shown to
 * the customer are current. (The backend still re-checks everything when the order is placed.)
 */
export function getProduct(
  slug: string,
  options: { fresh?: boolean } = {},
): Promise<Result<Product>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockProductBySlug(slug)));
  }
  return settle(
    apiRequest<Product>(endpoints.product(slug), {
      revalidate: options.fresh ? false : 60,
      tags: ["products"],
    }),
  );
}

export function listCategories(): Promise<Result<Paginated<Category> | Category[]>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockCategories()));
  }
  return settle(
    apiRequest<Paginated<Category> | Category[]>(endpoints.categories, {
      revalidate: 300,
      tags: ["categories"],
    }),
  );
}

/** The categories response may be paginated or a bare array (shape unspecified, R9). Normalise. */
export function categoriesFrom(data: Paginated<Category> | Category[]): Category[] {
  return Array.isArray(data) ? data : data.results;
}
