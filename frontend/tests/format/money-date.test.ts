import { describe, expect, it } from "vitest";
import { formatDate, formatDateRange } from "@/lib/format/date";
import { formatNpr } from "@/lib/format/money";

describe("formatNpr", () => {
  it("formats decimal strings as NPR", () => {
    expect(formatNpr("650.00")).toMatch(/^NPR\s650\.00$/);
  });
  it("keeps precision and Indian/Nepalese grouping for large amounts", () => {
  expect(formatNpr("1250000.50")).toBe("NPR 12,50,000.50");
  });
  it("returns unparseable input unchanged instead of showing NaN", () => {
    expect(formatNpr("abc")).toBe("abc");
  });
});

describe("dates", () => {
  it("formats an ISO date in Nepal time", () => {
    expect(formatDate("2027-01-15T09:00:00+05:45")).toBe("15 Jan 2027");
  });
  it("collapses a same-day range", () => {
    expect(formatDateRange("2027-01-15T09:00:00+05:45", "2027-01-15T17:00:00+05:45")).toBe(
      "15 Jan 2027",
    );
  });
  it("shows both ends for multi-day ranges", () => {
    expect(formatDateRange("2027-01-15T09:00:00+05:45", "2027-01-16T17:00:00+05:45")).toBe(
      "15 Jan 2027 – 16 Jan 2027",
    );
  });
  it("returns the raw value for invalid dates", () => {
    expect(formatDate("not-a-date")).toBe("not-a-date");
  });
});
