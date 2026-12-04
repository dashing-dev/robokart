import type { CommunitySubmissionRequest, SubmissionKind } from "@/lib/api/types/community";
import { safeHttpUrl } from "@/lib/saas";

/**
 * UX-level validation for the community submission form. The backend re-validates, and every
 * submission is PENDING moderation: nothing the visitor enters is published automatically.
 */
export interface SubmissionValues {
  kind: SubmissionKind;
  title: string;
  summary: string;
  description: string;
  category: string;
  organizer: string;
  country: string;
  location_type: "physical" | "online";
  location: string;
  starts_at: string;
  ends_at: string;
  deadline: string;
  official_url: string;
  eligibility: string;
  submitter_name: string;
  submitter_email: string;
  consent: boolean;
}

export type SubmissionErrors = Record<string, string[]>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function emptySubmission(): SubmissionValues {
  return {
    kind: "event",
    title: "",
    summary: "",
    description: "",
    category: "",
    organizer: "",
    country: "",
    location_type: "physical",
    location: "",
    starts_at: "",
    ends_at: "",
    deadline: "",
    official_url: "",
    eligibility: "",
    submitter_name: "",
    submitter_email: "",
    consent: false,
  };
}

export function validateSubmission(v: SubmissionValues): SubmissionErrors {
  const errors: SubmissionErrors = {};
  const add = (key: string, message: string) => {
    (errors[key] ??= []).push(message);
  };

  if (!v.title.trim()) add("title", "Enter a title.");
  else if (v.title.trim().length > 200) add("title", "Keep the title under 200 characters.");
  if (!v.summary.trim()) add("summary", "Write a one or two sentence summary.");
  else if (v.summary.trim().length > 500) add("summary", "Keep the summary under 500 characters.");
  if (v.description.trim().length > 5000) add("description", "Keep this under 5000 characters.");
  if (!v.organizer.trim()) add("organizer", "Name the organiser.");
  if (!v.country.trim()) add("country", "Enter the country.");
  if (v.location_type === "physical" && !v.location.trim()) {
    add("location", "Enter the venue and city for an in-person entry.");
  }

  for (const key of ["starts_at", "ends_at", "deadline"] as const) {
    const value = v[key].trim();
    if (value && !DATE.test(value)) add(key, "Use the date format YYYY-MM-DD.");
  }
  if (DATE.test(v.starts_at) && DATE.test(v.ends_at) && v.ends_at < v.starts_at) {
    add("ends_at", "The end date can't be before the start date.");
  }

  if (!v.official_url.trim()) add("official_url", "Enter the official page or source link.");
  else if (!safeHttpUrl(v.official_url.trim())) {
    add("official_url", "Enter a full link starting with https://");
  }

  if (!v.submitter_name.trim()) add("submitter_name", "Enter your name.");
  if (!v.submitter_email.trim()) add("submitter_email", "Enter your email address.");
  else if (!EMAIL.test(v.submitter_email.trim())) {
    add("submitter_email", "Enter a valid email address, like name@example.com.");
  }
  if (!v.consent) add("consent", "Please confirm so we can review and contact you.");
  return errors;
}

export function buildSubmissionRequest(v: SubmissionValues): CommunitySubmissionRequest {
  const optional = (s: string) => (s.trim() ? s.trim() : undefined);
  return {
    kind: v.kind,
    title: v.title.trim(),
    summary: v.summary.trim(),
    description: optional(v.description),
    category: optional(v.category),
    organizer: v.organizer.trim(),
    country: v.country.trim(),
    location_type: v.location_type,
    location: optional(v.location),
    starts_at: optional(v.starts_at),
    ends_at: optional(v.ends_at),
    deadline: optional(v.deadline),
    official_url: v.official_url.trim(),
    eligibility: optional(v.eligibility),
    submitter_name: v.submitter_name.trim(),
    submitter_email: v.submitter_email.trim(),
    consent: v.consent,
  };
}
