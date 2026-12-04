import type { CommunityEvent } from "@/lib/api/types/events";
import type { Opportunity } from "@/lib/api/types/opportunities";
import { safeHttpUrl } from "@/lib/saas";

/**
 * One view model for events and opportunities so list, filter and detail code is shared.
 * Nothing here invents data: absent fields stay null/empty and the UI says so or hides the row.
 */
export type ListingKind = "event" | "opportunity";
export type LocationMode = "online" | "physical" | "other";

export interface Listing {
  kind: ListingKind;
  id: string;
  slug: string;
  href: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  organizer: string;
  country: string;
  mode: LocationMode;
  location: string;
  startsAt: string | null;
  endsAt: string | null;
  deadline: string | null;
  eligibility: string;
  officialUrl: string | null; // already filtered to http(s)
  checkedAt: string | null;
}

function mode(value: string): LocationMode {
  const v = value.trim().toLowerCase();
  return v === "online" || v === "physical" ? v : "other";
}

export function fromEvent(e: CommunityEvent): Listing {
  return {
    kind: "event",
    id: e.id,
    slug: e.slug,
    href: `/community/events/${e.slug}`,
    title: e.title,
    summary: e.summary,
    description: e.description,
    category: e.category,
    organizer: e.organizer,
    country: e.country,
    mode: mode(e.location_type),
    location: e.location,
    startsAt: e.starts_at,
    endsAt: e.ends_at,
    deadline: e.registration_deadline,
    eligibility: "",
    officialUrl: safeHttpUrl(e.official_url),
    checkedAt: e.source_checked_at,
  };
}

export function fromOpportunity(o: Opportunity): Listing {
  return {
    kind: "opportunity",
    id: o.id,
    slug: o.slug,
    href: `/community/opportunities/${o.slug}`,
    title: o.title,
    summary: o.summary,
    description: o.description,
    category: o.category,
    organizer: o.organizer,
    country: o.country,
    mode: mode(o.location_type),
    location: o.location,
    startsAt: o.starts_at,
    endsAt: o.ends_at,
    deadline: o.deadline,
    eligibility: o.eligibility,
    officialUrl: safeHttpUrl(o.official_url),
    checkedAt: o.source_checked_at,
  };
}

export function isNational(listing: Pick<Listing, "country">): boolean {
  return listing.country.trim().toLowerCase() === "nepal";
}

const time = (iso: string | null): number | null => {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : t;
};

/** The date that decides whether a listing is still "upcoming". Undated listings are never past. */
function relevantEnd(l: Listing): number | null {
  return time(l.endsAt) ?? time(l.startsAt) ?? time(l.deadline);
}

export function isPast(listing: Listing, now: number): boolean {
  const end = relevantEnd(listing);
  return end !== null && end < now;
}

export type DeadlineState = "none" | "open" | "closed";

export function deadlineState(deadline: string | null, now: number): DeadlineState {
  const t = time(deadline);
  if (t === null) return "none";
  return t >= now ? "open" : "closed";
}

/** Upcoming: soonest first, undated last. Past: most recent first. */
export function sortListings(listings: Listing[], past: boolean): Listing[] {
  const key = (l: Listing) => time(l.startsAt) ?? time(l.deadline);
  return [...listings].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    if (ka === null && kb === null) return a.title.localeCompare(b.title);
    if (ka === null) return 1;
    if (kb === null) return -1;
    return past ? kb - ka : ka - kb;
  });
}

/** "competition" -> "Competition", "science_fair" -> "Science fair". Values are not invented. */
export function categoryLabel(value: string): string {
  const text = value.trim().replace(/[_-]+/g, " ");
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "Uncategorised";
}

export function modeLabel(m: LocationMode): string {
  return m === "online" ? "Online" : m === "physical" ? "In person" : "Location to be confirmed";
}
