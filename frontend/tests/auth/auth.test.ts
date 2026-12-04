import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api/client";
import { humanize, isValidId } from "@/lib/account/labels";
import { DEFAULT_AFTER_LOGIN, loginHref, safeNext } from "@/lib/auth/redirect";

describe("safeNext", () => {
  it("allows same-site paths", () => {
    expect(safeNext("/account/orders")).toBe("/account/orders");
    expect(safeNext("/shop?q=a")).toBe("/shop?q=a");
  });
  it("rejects open-redirect and unsafe values", () => {
    for (const bad of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "account",
      "/login",
      "/login?next=/x",
      "/a\nb",
      "",
    ]) {
      expect(safeNext(bad)).toBe(DEFAULT_AFTER_LOGIN);
    }
    expect(safeNext(undefined)).toBe(DEFAULT_AFTER_LOGIN);
    expect(safeNext("/" + "a".repeat(400))).toBe(DEFAULT_AFTER_LOGIN);
  });
  it("uses the first value of repeated params and builds a login href", () => {
    expect(safeNext(["/account/academy", "//x"])).toBe("/account/academy");
    expect(loginHref("/account/orders")).toBe("/login?next=%2Faccount%2Forders");
    expect(loginHref("//evil")).toBe("/login?next=%2Faccount");
  });
});

describe("account helpers", () => {
  it("humanises values and validates ids", () => {
    expect(humanize("in_progress")).toBe("In progress");
    expect(isValidId("fixture_order_1")).toBe(true);
    expect(isValidId("../x")).toBe(false);
  });
});

describe("CSRF header on unsafe requests", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://api.test/api/v1");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).endsWith("/auth/csrf/")) {
        return new Response(JSON.stringify({ csrf_token: "tok123" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response("{}", { status: 200 });
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("adds the header to POST but not to GET", async () => {
    await apiRequest("/auth/login/", { method: "POST", body: { a: 1 } });
    await apiRequest("/programs/", { retries: 0 });
    const csrf = fetchMock.mock.calls[0]?.[1] as RequestInit;
    const post = fetchMock.mock.calls[1]?.[1] as RequestInit;
    const get = fetchMock.mock.calls[2]?.[1] as RequestInit;
    expect(csrf.credentials).toBe("include");
    expect((post.headers as Record<string, string>)["X-CSRFToken"]).toBe("tok123");
    expect((get.headers as Record<string, string>)["X-CSRFToken"]).toBeUndefined();
    expect(post.credentials).toBe("include");
  });
});
