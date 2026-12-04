import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import type { Paginated } from "../types/common";
import type { CommunityEvent } from "../types/events";
import { collectPages } from "./paginate";
import { isMockMode } from "@/lib/config/env";

const pageQuery = (page: number) => (page > 1 ? { page: String(page) } : undefined);

export function listEvents(page = 1): Promise<Result<Paginated<CommunityEvent>>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockEvents()));
  }
  return settle(
    apiRequest<Paginated<CommunityEvent>>(endpoints.events, {
      query: pageQuery(page),
      revalidate: 120,
      tags: ["events"],
    }),
  );
}

/** Every event (all pages, capped). Filters are applied by the frontend (R19). */
export function listAllEvents() {
  return collectPages((page) => listEvents(page));
}

export function getEvent(slug: string): Promise<Result<CommunityEvent>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockEvent(slug)));
  }
  return settle(
    apiRequest<CommunityEvent>(endpoints.event(slug), { revalidate: 120, tags: ["events"] }),
  );
}
