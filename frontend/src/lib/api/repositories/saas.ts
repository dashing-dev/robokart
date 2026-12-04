import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import type { Paginated } from "../types/common";
import type { SaasProduct } from "../types/saas";
import { isMockMode } from "@/lib/config/env";

/**
 * There is no detail endpoint for SaaS products in the shared brief (API_CONTRACT R17), so a
 * product is found in the list by slug. Looks at the first page only until pagination/filter
 * parameters are defined (R8). `data: null` means the list loaded but the slug is not in it.
 */
export async function getSaasProductBySlug(slug: string): Promise<Result<SaasProduct | null>> {
  const list = await listSaasProducts();
  if (!list.ok) return list;
  return { ok: true, data: list.data.results.find((p) => p.slug === slug) ?? null };
}

export function listSaasProducts(): Promise<Result<Paginated<SaasProduct>>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockSaasProducts()));
  }
  return settle(
    apiRequest<Paginated<SaasProduct>>(endpoints.saasProducts, {
      revalidate: 300,
      tags: ["saas"],
    }),
  );
}
