import type { Result } from "../result";
import type { Paginated } from "../types/common";

/**
 * Collects every page of a list (following `next`) up to `maxPages`, so filters that the API does
 * not offer (API_CONTRACT R19) can still be applied correctly to the full curated set.
 * Returns the first error if the very first page fails; a later failure returns what was loaded
 * with `partial: true` so pages can say the list may be incomplete.
 */
export async function collectPages<T>(
  fetchPage: (page: number) => Promise<Result<Paginated<T>>>,
  maxPages = 10,
): Promise<Result<{ items: T[]; partial: boolean }>> {
  const first = await fetchPage(1);
  if (!first.ok) return first;
  const items = [...first.data.results];
  let next = first.data.next;
  let page = 1;
  while (next && page < maxPages) {
    page += 1;
    const res = await fetchPage(page);
    if (!res.ok) return { ok: true, data: { items, partial: true } };
    items.push(...res.data.results);
    next = res.data.next;
  }
  return { ok: true, data: { items, partial: next !== null } };
}
