import { isNational, isPast, sortListings, type Listing, type LocationMode } from "./listing";

export type Scope = "" | "national" | "international";
export type When = "upcoming" | "past";

export interface CommunityParams {
  scope: Scope;
  category: string;
  mode: "" | Exclude<LocationMode, "other">;
  when: When;
}

type RawParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined): string =>
  Array.isArray(v) ? (v[0] ?? "") : (v ?? "");

export function parseCommunityParams(raw: RawParams): CommunityParams {
  const scope = first(raw.scope);
  const mode = first(raw.mode);
  const when = first(raw.when);
  return {
    scope: scope === "national" || scope === "international" ? scope : "",
    category: first(raw.category).trim().slice(0, 60),
    mode: mode === "online" || mode === "physical" ? mode : "",
    when: when === "past" ? "past" : "upcoming",
  };
}

export function communityHref(basePath: string, params: Partial<CommunityParams>): string {
  const search = new URLSearchParams();
  if (params.scope) search.set("scope", params.scope);
  if (params.category) search.set("category", params.category);
  if (params.mode) search.set("mode", params.mode);
  if (params.when === "past") search.set("when", "past");
  const qs = search.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/** Applies URL filters to the full set and sorts. `now` is injected so this stays testable. */
export function filterListings(
  listings: Listing[],
  params: CommunityParams,
  now: number,
): Listing[] {
  const past = params.when === "past";
  const matches = listings.filter((l) => {
    if (isPast(l, now) !== past) return false;
    if (params.scope === "national" && !isNational(l)) return false;
    if (params.scope === "international" && isNational(l)) return false;
    if (params.category && l.category.toLowerCase() !== params.category.toLowerCase()) return false;
    if (params.mode && l.mode !== params.mode) return false;
    return true;
  });
  return sortListings(matches, past);
}

/** Categories actually present in the data, so the filter never offers an empty choice. */
export function categoriesOf(listings: Listing[]): string[] {
  return [...new Set(listings.map((l) => l.category.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
}
