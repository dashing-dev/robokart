import { describe, expect, it } from "vitest";
import type { CommunityEvent } from "@/lib/api/types/events";
import type { Opportunity } from "@/lib/api/types/opportunities";
import { collectPages } from "@/lib/api/repositories/paginate";
import {
  categoriesOf,
  communityHref,
  filterListings,
  parseCommunityParams,
} from "@/lib/community/filter";
import {
  categoryLabel,
  deadlineState,
  fromEvent,
  fromOpportunity,
  isNational,
  isPast,
} from "@/lib/community/listing";
import {
  buildSubmissionRequest,
  emptySubmission,
  validateSubmission,
} from "@/lib/community/submission";

const NOW = Date.parse("2026-11-04T00:00:00+05:45");

const event = (over: Partial<CommunityEvent> = {}): CommunityEvent => ({
  id: "e1",
  title: "T",
  slug: "t",
  summary: "",
  description: "",
  category: "competition",
  organizer: "Org",
  location_type: "physical",
  country: "Nepal",
  location: "KTM",
  starts_at: "2027-01-15T09:00:00+05:45",
  ends_at: "2027-01-16T17:00:00+05:45",
  registration_deadline: "2027-01-05T23:59:00+05:45",
  official_url: "https://example.org/e",
  status: "published",
  source_checked_at: null,
  ...over,
});

const opp = (over: Partial<Opportunity> = {}): Opportunity => ({
  id: "o1",
  title: "O",
  slug: "o",
  summary: "",
  description: "",
  category: "scholarship",
  organizer: "Org",
  location_type: "online",
  country: "Japan",
  location: "",
  deadline: "2027-03-01T23:59:00+05:45",
  starts_at: null,
  ends_at: null,
  eligibility: "",
  official_url: "javascript:alert(1)",
  status: "published",
  source_checked_at: null,
  ...over,
});

describe("listing normalisation", () => {
  it("drops non-http(s) official URLs", () => {
    expect(fromOpportunity(opp()).officialUrl).toBeNull();
    expect(fromEvent(event()).officialUrl).toBe("https://example.org/e");
  });
  it("treats Nepal case-insensitively as national", () => {
    expect(isNational({ country: " nepal " })).toBe(true);
    expect(isNational({ country: "India" })).toBe(false);
  });
  it("labels categories without inventing values", () => {
    expect(categoryLabel("science_fair")).toBe("Science fair");
    expect(categoryLabel("")).toBe("Uncategorised");
  });
});

describe("past and deadline logic", () => {
  it("is past only when a known end is before now", () => {
    expect(isPast(fromEvent(event()), NOW)).toBe(false);
    expect(isPast(fromEvent(event({ ends_at: "2026-01-01T00:00:00+05:45" })), NOW)).toBe(true);
    expect(
      isPast(fromEvent(event({ starts_at: "", ends_at: null, registration_deadline: null })), NOW),
    ).toBe(false);
  });
  it("reports deadline state", () => {
    expect(deadlineState(null, NOW)).toBe("none");
    expect(deadlineState("2027-01-05T23:59:00+05:45", NOW)).toBe("open");
    expect(deadlineState("2026-01-05T23:59:00+05:45", NOW)).toBe("closed");
  });
});

describe("filters", () => {
  const all = [
    fromEvent(event()),
    fromEvent(event({ id: "e2", slug: "e2", country: "India", category: "hackathon" })),
    fromEvent(
      event({
        id: "e3",
        slug: "e3",
        ends_at: "2026-01-01T00:00:00+05:45",
        starts_at: "2025-12-30T00:00:00+05:45",
      }),
    ),
    fromOpportunity(opp()),
  ];
  it("defaults to upcoming and sorts soonest first", () => {
    const out = filterListings(all, parseCommunityParams({}), NOW);
    expect(out.map((l) => l.id)).toEqual(["e1", "e2", "o1"]);
    expect(out.some((l) => l.id === "e3")).toBe(false);
  });
  it("filters scope, category, mode and past", () => {
    const f = (raw: Record<string, string>) =>
      filterListings(all, parseCommunityParams(raw), NOW).map((l) => l.id);
    expect(f({ scope: "national" })).toEqual(["e1"]);
    expect(f({ scope: "international" }).sort()).toEqual(["e2", "o1"]);
    expect(f({ category: "hackathon" })).toEqual(["e2"]);
    expect(f({ mode: "online" })).toEqual(["o1"]);
    expect(f({ when: "past" })).toEqual(["e3"]);
  });
  it("whitelists params and builds clean URLs", () => {
    expect(parseCommunityParams({ scope: "x", mode: "y", when: "z" })).toEqual({
      scope: "",
      category: "",
      mode: "",
      when: "upcoming",
    });
    expect(communityHref("/community/events", {})).toBe("/community/events");
    expect(communityHref("/community/events", { scope: "national", when: "past" })).toBe(
      "/community/events?scope=national&when=past",
    );
    expect(categoriesOf(all)).toEqual(["competition", "hackathon", "scholarship"]);
  });
});

describe("collectPages", () => {
  const page = (results: number[], next: string | null) => ({
    ok: true as const,
    data: { count: 3, next, previous: null, results },
  });
  it("follows next and flags partial results", async () => {
    const ok = await collectPages(async (p) => (p === 1 ? page([1, 2], "n") : page([3], null)));
    expect(ok).toEqual({ ok: true, data: { items: [1, 2, 3], partial: false } });
    const capped = await collectPages(async () => page([1], "n"), 2);
    expect(capped.ok && capped.data.partial).toBe(true);
  });
});

describe("submission validation", () => {
  it("requires the essentials and a safe URL", () => {
    const errors = validateSubmission({ ...emptySubmission(), official_url: "javascript:x" });
    expect(Object.keys(errors)).toEqual(
      expect.arrayContaining([
        "title",
        "summary",
        "organizer",
        "country",
        "location",
        "official_url",
        "submitter_name",
        "submitter_email",
        "consent",
      ]),
    );
  });
  it("accepts a complete entry and omits empty optionals", () => {
    const v = {
      ...emptySubmission(),
      title: "T",
      summary: "S",
      organizer: "O",
      country: "Nepal",
      location: "KTM",
      official_url: "https://example.org",
      submitter_name: "N",
      submitter_email: "n@example.com",
      consent: true,
      starts_at: "2027-01-02",
      ends_at: "2027-01-01",
    };
    expect(validateSubmission(v)["ends_at"]).toBeDefined();
    const ok = { ...v, ends_at: "2027-01-03" };
    expect(validateSubmission(ok)).toEqual({});
    expect(buildSubmissionRequest(ok).description).toBeUndefined();
  });
});
