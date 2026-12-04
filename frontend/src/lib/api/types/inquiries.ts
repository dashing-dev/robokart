// UNVERIFIED (API_CONTRACT R12): the brief names the inquiry TYPES (§5.10) and says to capture
// project context, desired outcome, timeline, organization and contact details, but defines no
// request schema. The field names below are the FRONTEND's proposal and must be confirmed or
// replaced by the backend's OpenAPI schema before this is marked integrated.

export type InquiryType =
  | "course_interest"
  | "institutional_partnership"
  | "exhibition"
  | "event_management"
  | "project_development"
  | "hardware_software_solution"
  | "general";

export interface InquiryRequest {
  inquiry_type: InquiryType;
  name: string;
  email: string;
  phone?: string;
  organization?: string;
  message?: string;
  /** Type-specific answers, e.g. { project_context, desired_outcome, timeline }. */
  details?: Record<string, string>;
  /** Explicit consent to be contacted about this enquiry. */
  consent: boolean;
  /** Page the enquiry was sent from (inquiry "source" in brief §5.10). */
  source?: string;
}

/** Response schema is unspecified. Treated as opaque. */
export type InquiryReceipt = Record<string, unknown>;
