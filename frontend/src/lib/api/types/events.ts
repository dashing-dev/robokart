// UNVERIFIED: shape taken from the illustrative example in the brief (§15) [EXAMPLE].
// Not assumed (requested in API_CONTRACT R7): Robokart relationship, organizer type, tags,
// eligibility notes, cover image, timezone.
export interface CommunityEvent {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  category: string;
  organizer: string;
  location_type: string; // e.g. "physical" | "online" (values unconfirmed)
  country: string;
  location: string;
  starts_at: string; // ISO 8601 with offset
  ends_at: string | null;
  registration_deadline: string | null;
  official_url: string | null;
  status: string;
  source_checked_at: string | null;
}
