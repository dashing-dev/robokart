import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import type { Paginated } from "../types/common";
import type { Opportunity } from "../types/opportunities";
import { collectPages } from "./paginate";
import { isMockMode } from "@/lib/config/env";

export function listOpportunities(page = 1): Promise<Result<Paginated<Opportunity>>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockOpportunities()));
  }
  return settle(
    apiRequest<Paginated<Opportunity>>(endpoints.opportunities, {
      query: page > 1 ? { page: String(page) } : undefined,
      revalidate: 120,
      tags: ["opportunities"],
    }),
  );
}

export function listAllOpportunities() {
  return collectPages((page) => listOpportunities(page));
}

export function getOpportunity(slug: string): Promise<Result<Opportunity>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockOpportunity(slug)));
  }
  return settle(
    apiRequest<Opportunity>(endpoints.opportunity(slug), {
      revalidate: 120,
      tags: ["opportunities"],
    }),
  );
}
