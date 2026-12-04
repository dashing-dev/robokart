import type { InquiryType } from "@/lib/api/types/inquiries";

/**
 * Per-type form configuration. One InquiryForm renders every enquiry type from this.
 * Field set follows the brief (§5.6, §5.10): collect only what the chosen type needs; for
 * project work capture context, desired outcome, timeline, organisation and contact details.
 * NEEDS CONFIRMATION by the Robokart team: wording, and which fields are really required.
 */

export interface SelectOption {
  value: string;
  label: string;
}

export interface ExtraField {
  name: string;
  label: string;
  kind: "text" | "textarea" | "select";
  required?: boolean;
  hint?: string;
  placeholder?: string;
  options?: SelectOption[];
  maxLength?: number;
}

export interface InquiryTypeConfig {
  type: InquiryType;
  label: string;
  summary: string;
  organization: "hidden" | "optional" | "required";
  extraFields: ExtraField[];
  messageLabel: string;
  messageHint?: string;
  messageRequired: boolean;
  /** Shown above the submit button (e.g. "no confidential files"). */
  notice?: string;
}

const noConfidential =
  "Please don't include confidential or sensitive documents or personal identity details in this form. We will tell you how to share files securely if needed.";

export const inquiryConfigs: Record<InquiryType, InquiryTypeConfig> = {
  course_interest: {
    type: "course_interest",
    label: "Course enquiry",
    summary: "Ask about courses, workshops and programs.",
    organization: "hidden",
    extraFields: [
      {
        name: "interest",
        label: "Program or topic of interest",
        kind: "text",
        placeholder: "e.g. robotics, electronics, drones, AI",
        maxLength: 150,
      },
      {
        name: "learner_level",
        label: "Learner's grade or level",
        kind: "text",
        hint: "For example Grade 8 or undergraduate. Please don't enter a child's name here.",
        maxLength: 100,
      },
    ],
    messageLabel: "Your question",
    messageRequired: false,
  },
  institutional_partnership: {
    type: "institutional_partnership",
    label: "School or college partnership",
    summary: "Training, clubs, projects, competitions, teacher development or lab support.",
    organization: "required",
    extraFields: [
      { name: "role", label: "Your role", kind: "text", maxLength: 100 },
      {
        name: "student_count",
        label: "Approximate number of students",
        kind: "text",
        maxLength: 50,
      },
    ],
    messageLabel: "What would you like to explore?",
    messageRequired: true,
  },
  exhibition: {
    type: "exhibition",
    label: "Exhibition proposal",
    summary: "Request a quotation for a science, robotics and innovation exhibition.",
    organization: "required",
    extraFields: [
      { name: "role", label: "Your role", kind: "text", maxLength: 100 },
      {
        name: "student_count",
        label: "Approximate number of students taking part",
        kind: "text",
        maxLength: 50,
      },
      {
        name: "timeframe",
        label: "Preferred timeframe",
        kind: "text",
        placeholder: "e.g. a month or term",
        maxLength: 100,
      },
      { name: "venue", label: "Venue or location", kind: "text", maxLength: 150 },
    ],
    messageLabel: "Anything else we should know?",
    messageHint:
      "Pricing depends on project selection, student count, duration, venue and requirements, so a quotation is prepared after we understand your plans.",
    messageRequired: false,
  },
  event_management: {
    type: "event_management",
    label: "Event management",
    summary: "Ask Robokart to plan or run a technical event for your organisation.",
    organization: "required",
    extraFields: [
      { name: "event_type", label: "Type of event", kind: "text", maxLength: 150 },
      { name: "timeframe", label: "Preferred timeframe", kind: "text", maxLength: 100 },
      {
        name: "expected_participants",
        label: "Expected number of participants",
        kind: "text",
        maxLength: 50,
      },
    ],
    messageLabel: "Tell us about the event",
    messageRequired: true,
  },
  project_development: {
    type: "project_development",
    label: "Project development",
    summary: "Student, academic or institutional project guidance and development.",
    organization: "optional",
    extraFields: [
      {
        name: "project_context",
        label: "Project context",
        kind: "textarea",
        required: true,
        hint: "What is the project, and what is it for (course, institution, product, research)?",
        maxLength: 1500,
      },
      {
        name: "desired_outcome",
        label: "Desired outcome",
        kind: "textarea",
        required: true,
        maxLength: 1000,
      },
      {
        name: "timeline",
        label: "Timeline",
        kind: "text",
        required: true,
        placeholder: "e.g. needed by a certain month",
        maxLength: 150,
      },
    ],
    messageLabel: "Anything else?",
    messageRequired: false,
    notice: noConfidential,
  },
  hardware_software_solution: {
    type: "hardware_software_solution",
    label: "Hardware or software solution",
    summary: "Custom hardware, embedded systems, IoT, PCB, software or web applications.",
    organization: "optional",
    extraFields: [
      {
        name: "project_context",
        label: "Project context",
        kind: "textarea",
        required: true,
        hint: "What problem are you trying to solve, and for whom?",
        maxLength: 1500,
      },
      {
        name: "desired_outcome",
        label: "Desired outcome",
        kind: "textarea",
        required: true,
        maxLength: 1000,
      },
      {
        name: "timeline",
        label: "Timeline",
        kind: "text",
        required: true,
        maxLength: 150,
      },
    ],
    messageLabel: "Anything else?",
    messageRequired: false,
    notice: noConfidential,
  },
  general: {
    type: "general",
    label: "General enquiry",
    summary: "Anything else.",
    organization: "hidden",
    extraFields: [],
    messageLabel: "Your message",
    messageRequired: true,
  },
};

export const inquiryTypeOrder: InquiryType[] = [
  "course_interest",
  "institutional_partnership",
  "exhibition",
  "event_management",
  "project_development",
  "hardware_software_solution",
  "general",
];

/** Short aliases used in links (`/contact?type=course`) plus the canonical names. */
const aliases: Record<string, InquiryType> = {
  course: "course_interest",
  courses: "course_interest",
  partnership: "institutional_partnership",
  partner: "institutional_partnership",
  exhibition: "exhibition",
  event: "event_management",
  events: "event_management",
  project: "project_development",
  solution: "hardware_software_solution",
  general: "general",
};

export function resolveInquiryType(value: string | string[] | undefined | null): InquiryType {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return "general";
  const key = raw.trim().toLowerCase();
  if (key in inquiryConfigs) return key as InquiryType;
  return aliases[key] ?? "general";
}

/** Consent wording. NEEDS CONFIRMATION by Robokart (and legal review) before launch. */
export const consentText =
  "I agree that Robokart Innovation Academy may use the details I've entered to reply to this enquiry.";
