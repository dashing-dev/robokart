import { describe, expect, it } from "vitest";
import { safeHttpUrl, statusLabel } from "@/lib/saas";

describe("statusLabel", () => {
  it("labels the statuses named in the brief", () => {
    expect(statusLabel("live")).toBe("Live");
    expect(statusLabel("beta")).toBe("Beta");
    expect(statusLabel("coming_soon")).toBe("Coming soon");
    expect(statusLabel("discontinued")).toBe("Discontinued");
  });
  it("makes unknown statuses readable instead of hiding them", () => {
    expect(statusLabel("in_review")).toBe("In review");
  });
});

describe("safeHttpUrl", () => {
  it("allows http and https", () => {
    expect(safeHttpUrl("https://app.example.test/demo")).toBe("https://app.example.test/demo");
    expect(safeHttpUrl("http://localhost:4000")).toBe("http://localhost:4000/");
  });
  it("rejects dangerous or malformed URLs from editable content", () => {
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("data:text/html,<script>1</script>")).toBeNull();
    expect(safeHttpUrl("not a url")).toBeNull();
    expect(safeHttpUrl("")).toBeNull();
    expect(safeHttpUrl(null)).toBeNull();
    expect(safeHttpUrl(undefined)).toBeNull();
  });
});
