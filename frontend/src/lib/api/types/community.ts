// UNVERIFIED (API_CONTRACT R21): `POST /community/submissions/` is in the brief's endpoint map and
// submissions must be pending by default, but no request schema is given, and the brief says the
// form appears only "if enabled by the API". Frontend proposal below.
export type SubmissionKind = "event" | "opportunity";

export interface CommunitySubmissionRequest {
  kind: SubmissionKind;
  title: string;
  summary: string;
  description?: string;
  category?: string;
  organizer: string;
  country: string;
  location_type: "physical" | "online";
  location?: string;
  starts_at?: string; // date (YYYY-MM-DD)
  ends_at?: string;
  deadline?: string;
  official_url: string;
  eligibility?: string;
  submitter_name: string;
  submitter_email: string;
  consent: boolean;
}

/** Response schema is unspecified. Treated as opaque. */
export type CommunitySubmissionReceipt = Record<string, unknown>;
