import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import type { CommunitySubmissionReceipt, CommunitySubmissionRequest } from "../types/community";
import { isMockMode } from "@/lib/config/env";

/**
 * POST /community/submissions/. Submissions are PENDING moderation by default (brief §5.8/§9);
 * nothing is published by this call. Never auto-retried. Schema UNVERIFIED (R21).
 */
export function submitCommunityEntry(
  request: CommunitySubmissionRequest,
): Promise<Result<CommunitySubmissionReceipt>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockSubmitCommunityEntry()));
  }
  return settle(
    apiRequest<CommunitySubmissionReceipt>(endpoints.communitySubmissions, {
      method: "POST",
      body: request,
    }),
  );
}
