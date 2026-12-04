// UNVERIFIED (API_CONTRACT R19): the brief lists opportunities (scholarships, internships,
// international programmes) and says they share fields with events (§5.8), but gives no example
// payload. This shape is the FRONTEND's proposal, modelled on the event example. Confirm or replace
// it from the OpenAPI schema before marking opportunities integrated.
export interface Opportunity {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  category: string; // e.g. scholarship | internship | competition | programme (values unconfirmed)
  organizer: string;
  location_type: string;
  country: string;
  location: string;
  /** Closing date for applications, ISO 8601. */
  deadline: string | null;
  /** Programme dates, if any. */
  starts_at: string | null;
  ends_at: string | null;
  eligibility: string;
  official_url: string | null;
  status: string;
  source_checked_at: string | null;
}
