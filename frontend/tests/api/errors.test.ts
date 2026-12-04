import { describe, expect, it } from "vitest";
import { ApiError, parseApiError } from "@/lib/api/errors";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("parseApiError", () => {
  it("maps the agreed validation error shape", async () => {
    const error = await parseApiError(
      jsonResponse(400, {
        detail: "Please correct the highlighted fields.",
        code: "validation_error",
        errors: { email: ["Enter a valid email address."] },
      }),
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.code).toBe("validation_error");
    expect(error.isValidation).toBe(true);
    expect(error.message).toBe("Please correct the highlighted fields.");
    expect(error.fieldErrors).toEqual({ email: ["Enter a valid email address."] });
  });

  it("falls back to a generic message and http_<status> code for non-JSON bodies", async () => {
    const error = await parseApiError(new Response("<html>Traceback...</html>", { status: 500 }));
    expect(error.code).toBe("http_500");
    expect(error.message).not.toContain("Traceback");
    expect(error.fieldErrors).toEqual({});
  });

  it("ignores malformed field errors instead of crashing", async () => {
    const error = await parseApiError(
      jsonResponse(400, { detail: "x", code: "validation_error", errors: { a: [1, "ok"], b: 5 } }),
    );
    expect(error.fieldErrors).toEqual({ a: ["ok"] });
  });

  it("exposes status helpers", async () => {
    expect((await parseApiError(jsonResponse(401, {}))).isUnauthenticated).toBe(true);
    expect((await parseApiError(jsonResponse(403, {}))).isForbidden).toBe(true);
    expect((await parseApiError(jsonResponse(404, {}))).isNotFound).toBe(true);
    expect((await parseApiError(jsonResponse(429, {}))).isRateLimited).toBe(true);
  });
});

describe("nested field errors", () => {
  it("flattens nested serializer errors into dotted keys", async () => {
    const error = await parseApiError(
      jsonResponse(400, {
        detail: "Invalid.",
        code: "validation_error",
        errors: {
          customer: { email: ["Bad email."] },
          items: [{ quantity: ["Too many."] }],
        },
      }),
    );
    expect(error.fieldErrors["customer.email"]).toEqual(["Bad email."]);
    expect(error.fieldErrors["items.0.quantity"]).toEqual(["Too many."]);
  });
});
