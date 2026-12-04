import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import type { SiteSettings } from "../types/site";
import { isMockMode } from "@/lib/config/env";

export function getSiteSettings(): Promise<Result<SiteSettings>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockSiteSettings()));
  }
  return settle(
    apiRequest<SiteSettings>(endpoints.siteSettings, { revalidate: 300, tags: ["site"] }),
  );
}
