import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { settle } from "@/lib/api/result";

const ok = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("apiRequest", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://api.test/api/v1");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns parsed JSON for successful GETs", async () => {
    fetchMock.mockResolvedValueOnce(ok({ count: 0, next: null, previous: null, results: [] }));
    const data = await apiRequest<{ count: number }>("/programs/", { retries: 0 });
    expect(data.count).toBe(0);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("http://api.test/api/v1/programs/");
  });

  it("builds query strings and skips empty values", async () => {
    fetchMock.mockResolvedValueOnce(ok({}));
    await apiRequest("/products/", { query: { q: "esp32", page: 2, empty: "", none: undefined } });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://api.test/api/v1/products/?q=esp32&page=2",
    );
  });

  it("throws a typed ApiError for non-OK responses", async () => {
    fetchMock.mockResolvedValueOnce(ok({ detail: "Nope.", code: "not_found" }, 404));
    await expect(apiRequest("/programs/x/", { retries: 0 })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
  });

  it("retries GETs on 5xx and then succeeds", async () => {
    fetchMock
      .mockResolvedValueOnce(ok({ detail: "down" }, 503))
      .mockResolvedValueOnce(ok({ fine: true }));
    const data = await apiRequest<{ fine: boolean }>("/programs/", { retries: 1 });
    expect(data.fine).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("NEVER retries writes, even on 5xx or network failure", async () => {
    fetchMock.mockResolvedValueOnce(ok({ detail: "down" }, 503));
    await expect(
      apiRequest("/orders/", { method: "POST", body: { items: [] } }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockReset();
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(apiRequest("/orders/", { method: "POST", body: {} })).rejects.toMatchObject({
      code: "network_error",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not retry 4xx", async () => {
    fetchMock.mockResolvedValueOnce(ok({ detail: "bad", code: "validation_error" }, 400));
    await expect(apiRequest("/inquiries/", { retries: 3 })).rejects.toMatchObject({ status: 400 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports network failure as network_error (status 0)", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(apiRequest("/programs/", { retries: 0 })).rejects.toMatchObject({
      status: 0,
      code: "network_error",
    });
  });

  it("settle() turns failures into a Result instead of throwing", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const result = await settle(apiRequest("/programs/", { retries: 0 }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.isNetwork).toBe(true);
  });

  it("sends JSON bodies for writes and sends no prices (callers control the body)", async () => {
    fetchMock.mockResolvedValueOnce(ok({ id: "1" }, 201));
    await apiRequest("/orders/", {
      method: "POST",
      body: { items: [{ product_id: "p1", quantity: 2 }] },
    });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ items: [{ product_id: "p1", quantity: 2 }] });
  });
});
