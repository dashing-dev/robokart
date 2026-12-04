import type { InquiryRequest } from "@/lib/api/types/inquiries";
import type { InquiryTypeConfig } from "./config";

/**
 * UX-level validation only, to give fast, specific feedback. The backend re-validates everything
 * and is authoritative. Server field errors are merged into the same shape.
 *
 * Error keys: "name" | "email" | "phone" | "organization" | "message" | "consent" | "details.<field>"
 */

export interface InquiryFormValues {
  name: string;
  email: string;
  phone: string;
  organization: string;
  message: string;
  details: Record<string, string>;
  consent: boolean;
}

export type InquiryErrors = Record<string, string[]>;

export const LIMITS = { name: 100, organization: 150, message: 2000, phone: 20 } as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s\-()]{7,20}$/;

export function emptyValues(): InquiryFormValues {
  return {
    name: "",
    email: "",
    phone: "",
    organization: "",
    message: "",
    details: {},
    consent: false,
  };
}

export function validateInquiry(
  config: InquiryTypeConfig,
  values: InquiryFormValues,
): InquiryErrors {
  const errors: InquiryErrors = {};
  const add = (key: string, message: string) => {
    (errors[key] ??= []).push(message);
  };

  const name = values.name.trim();
  if (!name) add("name", "Enter your name.");
  else if (name.length > LIMITS.name)
    add("name", `Keep your name under ${LIMITS.name} characters.`);

  const email = values.email.trim();
  if (!email) add("email", "Enter your email address.");
  else if (!EMAIL.test(email)) add("email", "Enter a valid email address, like name@example.com.");

  const phone = values.phone.trim();
  if (phone && !PHONE.test(phone)) {
    add("phone", "Enter a valid phone number, or leave it blank.");
  }

  const organization = values.organization.trim();
  if (config.organization === "required" && !organization) {
    add("organization", "Enter your school, college or organisation.");
  }
  if (organization.length > LIMITS.organization) {
    add("organization", `Keep this under ${LIMITS.organization} characters.`);
  }

  const message = values.message.trim();
  if (config.messageRequired && !message) add("message", "Write a short message.");
  if (message.length > LIMITS.message) {
    add("message", `Keep your message under ${LIMITS.message} characters.`);
  }

  for (const field of config.extraFields) {
    const value = (values.details[field.name] ?? "").trim();
    if (field.required && !value) add(`details.${field.name}`, `Fill in “${field.label}”.`);
    if (field.maxLength && value.length > field.maxLength) {
      add(`details.${field.name}`, `Keep this under ${field.maxLength} characters.`);
    }
  }

  if (!values.consent) add("consent", "Please tick the box to confirm you agree.");

  return errors;
}

/** Trim and drop empty optional values so only what the user actually provided is sent. */
export function buildInquiryRequest(
  config: InquiryTypeConfig,
  values: InquiryFormValues,
  extra: { source?: string; context?: Record<string, string> } = {},
): InquiryRequest {
  const details: Record<string, string> = {};
  for (const field of config.extraFields) {
    const value = (values.details[field.name] ?? "").trim();
    if (value) details[field.name] = value;
  }
  for (const [key, value] of Object.entries(extra.context ?? {})) {
    if (value) details[key] = value;
  }

  const request: InquiryRequest = {
    inquiry_type: config.type,
    name: values.name.trim(),
    email: values.email.trim(),
    consent: values.consent,
  };
  const phone = values.phone.trim();
  if (phone) request.phone = phone;
  if (config.organization !== "hidden" && values.organization.trim()) {
    request.organization = values.organization.trim();
  }
  const message = values.message.trim();
  if (message) request.message = message;
  if (Object.keys(details).length > 0) request.details = details;
  if (extra.source) request.source = extra.source;
  return request;
}
