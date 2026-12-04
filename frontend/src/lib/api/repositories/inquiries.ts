import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import type { InquiryReceipt, InquiryRequest } from "../types/inquiries";
import { isMockMode } from "@/lib/config/env";

/** POST /inquiries/. Writes are never auto-retried (see client.ts). Schema UNVERIFIED (R12). */
export function submitInquiry(request: InquiryRequest): Promise<Result<InquiryReceipt>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockSubmitInquiry()));
  }
  return settle(apiRequest<InquiryReceipt>(endpoints.inquiries, { method: "POST", body: request }));
}
