/**
 * Shop URL state: search text, sort and page live in the URL (shareable, works without JS).
 * Values are whitelisted/sanitised here before they reach the API.
 */

export type ShopSort = "" | "name" | "price_asc" | "price_desc";

export const SORT_OPTIONS: { value: ShopSort; label: string }[] = [
  { value: "", label: "Featured" },
  { value: "name", label: "Name, A to Z" },
  { value: "price_asc", label: "Price, low to high" },
  { value: "price_desc", label: "Price, high to low" },
];

export interface ShopParams {
  q: string;
  sort: ShopSort;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined): string =>
  Array.isArray(v) ? (v[0] ?? "") : (v ?? "");

export function parseShopParams(raw: RawParams): ShopParams {
  const q = first(raw.q).trim().slice(0, 100);
  const sortRaw = first(raw.sort);
  const sort = SORT_OPTIONS.some((o) => o.value === sortRaw) ? (sortRaw as ShopSort) : "";
  const pageNum = Number.parseInt(first(raw.page), 10);
  const page = Number.isFinite(pageNum) && pageNum >= 1 && pageNum <= 1000 ? pageNum : 1;
  return { q, sort, page };
}

/** Build a shop URL, omitting default values so links stay clean. */
export function shopHref(basePath: string, params: Partial<ShopParams>): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.sort) search.set("sort", params.sort);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const qs = search.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

const SLUG = /^[a-z0-9][a-z0-9_-]{0,99}$/i;
export function isValidSlug(value: string): boolean {
  return SLUG.test(value);
}
