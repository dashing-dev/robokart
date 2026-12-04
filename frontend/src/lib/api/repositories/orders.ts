import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import type { OrderReceipt, OrderRequest } from "../types/orders";
import { isMockMode } from "@/lib/config/env";

/**
 * POST /orders/. The body carries product IDs and quantities only. Writes are never auto-retried
 * (client.ts). The backend requires an Idempotency-Key to make uncertain retries safe.
 */
export function submitOrder(
  request: OrderRequest,
  idempotencyKey: string,
): Promise<Result<OrderReceipt>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockSubmitOrder()));
  }
  return settle(
    apiRequest<OrderReceipt>(endpoints.orders, {
      method: "POST",
      body: request,
      headers: { "Idempotency-Key": idempotencyKey },
    }),
  );
}
