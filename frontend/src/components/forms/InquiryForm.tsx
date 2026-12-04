"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { submitInquiry } from "@/lib/api/repositories/inquiries";
import type { InquiryType } from "@/lib/api/types/inquiries";
import {
  consentText,
  inquiryConfigs,
  inquiryTypeOrder,
  type ExtraField,
} from "@/lib/inquiries/config";
import {
  buildInquiryRequest,
  emptyValues,
  LIMITS,
  validateInquiry,
  type InquiryErrors,
  type InquiryFormValues,
} from "@/lib/inquiries/validate";
import { CheckboxField, SelectField, TextAreaField, TextField } from "./fields";

interface InquiryFormProps {
  initialType?: InquiryType;
  /** Show a selector so visitors can change the enquiry type (used on /contact). */
  allowTypeChange?: boolean;
  /** Restrict the selector to these types (default: all). Only used with allowTypeChange. */
  types?: InquiryType[];
  /** Page the enquiry is sent from, recorded as the inquiry source. */
  source: string;
  /** Extra context sent with the enquiry (e.g. the program being asked about). */
  context?: Record<string, string>;
  submitLabel?: string;
}

const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  email: "Email",
  phone: "Phone",
  organization: "Organisation",
  message: "Message",
  consent: "Consent",
};

export function InquiryForm({
  initialType = "general",
  allowTypeChange = false,
  types,
  source,
  context,
  submitLabel = "Send enquiry",
}: InquiryFormProps) {
  const uid = useId();
  const [type, setType] = useState<InquiryType>(initialType);
  const [values, setValues] = useState<InquiryFormValues>(emptyValues);
  const [errors, setErrors] = useState<InquiryErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [errorVersion, setErrorVersion] = useState(0);
  const [honeypot, setHoneypot] = useState("");
  const summaryRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  const config = inquiryConfigs[type];
  const idFor = (key: string) => `${uid}-${key.replace(/\./g, "-")}`;

  // Move focus to the error summary after a failed submit, and to the success message after a send.
  useEffect(() => {
    if (errorVersion > 0) summaryRef.current?.focus();
  }, [errorVersion]);
  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  function clearError(key: string) {
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }
  function setField(key: "name" | "email" | "phone" | "organization" | "message", value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    clearError(key);
  }
  function setDetail(name: string, value: string) {
    setValues((prev) => ({ ...prev, details: { ...prev.details, [name]: value } }));
    clearError(`details.${name}`);
  }
  function changeType(next: InquiryType) {
    setType(next);
    // Keep contact details, drop answers that belonged to the previous type.
    setValues((prev) => ({ ...prev, details: {} }));
    setErrors({});
    setFormError(null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;

    // Honeypot: real visitors never see or fill this field. Pretend success, send nothing.
    if (honeypot) {
      setStatus("success");
      return;
    }

    const found = validateInquiry(config, values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setFormError(null);
      setErrorVersion((v) => v + 1);
      return;
    }

    setStatus("submitting");
    setErrors({});
    setFormError(null);

    const result = await submitInquiry(buildInquiryRequest(config, values, { source, context }));

    if (result.ok) {
      setStatus("success");
      return;
    }

    setStatus("idle");
    const error = result.error;
    if (error.isValidation && Object.keys(error.fieldErrors).length > 0) {
      setErrors(error.fieldErrors);
      setFormError(error.message);
    } else if (error.isRateLimited) {
      setFormError(
        "You've sent several enquiries in a short time. Please wait a few minutes and try again.",
      );
    } else if (error.isNetwork) {
      setFormError(
        "We couldn't reach the server, so your enquiry was not sent. Your answers are still here. Please try again.",
      );
    } else {
      setFormError(
        "Something went wrong and your enquiry may not have been sent. Your answers are still here. Please try again, or contact us by phone or email.",
      );
    }
    setErrorVersion((v) => v + 1);
  }

  function reset() {
    setValues(emptyValues());
    setErrors({});
    setFormError(null);
    setStatus("idle");
  }

  if (status === "success") {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="border border-navy-900 bg-navy-50 p-6 outline-none"
      >
        <p className="font-display text-xl font-bold text-navy-900">
          Thank you. Your enquiry has been sent.
        </p>
        <p className="mt-2 max-w-[56ch] text-ink">
          We&rsquo;ll use the details you gave to reply to you.
        </p>
        <div className="mt-5">
          <Button variant="secondary" onClick={reset}>
            Send another enquiry
          </Button>
        </div>
      </div>
    );
  }

  const errorEntries = Object.entries(errors);
  const submitting = status === "submitting";

  const renderExtra = (field: ExtraField) => {
    const key = `details.${field.name}`;
    const common = {
      id: idFor(key),
      name: `details.${field.name}`,
      label: field.label,
      value: values.details[field.name] ?? "",
      onChange: (v: string) => setDetail(field.name, v),
      required: field.required,
      hint: field.hint,
      errors: errors[key],
    };
    if (field.kind === "textarea") {
      return <TextAreaField key={field.name} {...common} rows={4} maxLength={field.maxLength} />;
    }
    return (
      <TextField
        key={field.name}
        {...common}
        placeholder={field.placeholder}
        maxLength={field.maxLength}
      />
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate aria-label={config.label} className="space-y-6">
      {errorEntries.length > 0 || formError ? (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="border-2 border-signal bg-signal-tint p-5 outline-none"
        >
          <p className="font-display text-lg font-bold text-navy-900">
            {errorEntries.length > 0 ? "Please fix the following" : "Your enquiry was not sent"}
          </p>
          {formError ? <p className="mt-1 text-ink">{formError}</p> : null}
          {errorEntries.length > 0 ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-ink">
              {errorEntries.map(([key, messages]) => {
                const label =
                  FIELD_LABELS[key] ??
                  config.extraFields.find((f) => `details.${f.name}` === key)?.label ??
                  null;
                return (
                  <li key={key}>
                    {label ? (
                      <a
                        href={`#${idFor(key)}`}
                        className="font-semibold underline underline-offset-2"
                      >
                        {label}
                      </a>
                    ) : (
                      <span className="font-semibold">{key}</span>
                    )}
                    : {messages.join(" ")}
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : null}

      {allowTypeChange ? (
        <SelectField
          id={idFor("type")}
          name="inquiry_type"
          label="What is your enquiry about?"
          required
          value={type}
          onChange={(v) => changeType(v as InquiryType)}
          hint={config.summary}
          options={(types ?? inquiryTypeOrder).map((t) => ({
            value: t,
            label: inquiryConfigs[t].label,
          }))}
        />
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          id={idFor("name")}
          name="name"
          label="Your name"
          required
          autoComplete="name"
          maxLength={LIMITS.name}
          value={values.name}
          onChange={(v) => setField("name", v)}
          errors={errors.name}
        />
        <TextField
          id={idFor("email")}
          name="email"
          label="Email"
          type="email"
          inputMode="email"
          required
          autoComplete="email"
          value={values.email}
          onChange={(v) => setField("email", v)}
          errors={errors.email}
        />
        <TextField
          id={idFor("phone")}
          name="phone"
          label="Phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={LIMITS.phone}
          value={values.phone}
          onChange={(v) => setField("phone", v)}
          errors={errors.phone}
        />
        {config.organization !== "hidden" ? (
          <TextField
            id={idFor("organization")}
            name="organization"
            label="School, college or organisation"
            required={config.organization === "required"}
            autoComplete="organization"
            maxLength={LIMITS.organization}
            value={values.organization}
            onChange={(v) => setField("organization", v)}
            errors={errors.organization}
          />
        ) : null}
      </div>

      {config.extraFields.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {config.extraFields.map((field) => (
            <div
              key={field.name}
              className={field.kind === "textarea" ? "sm:col-span-2" : undefined}
            >
              {renderExtra(field)}
            </div>
          ))}
        </div>
      ) : null}

      <TextAreaField
        id={idFor("message")}
        name="message"
        label={config.messageLabel}
        required={config.messageRequired}
        hint={config.messageHint}
        maxLength={LIMITS.message}
        value={values.message}
        onChange={(v) => setField("message", v)}
        errors={errors.message}
      />

      {/* Honeypot: hidden from people and assistive tech. Bots that fill it are ignored. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Leave this field empty
          <input
            type="text"
            name="company_website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </label>
      </div>

      {config.notice ? (
        <p className="border-l-2 border-navy-900 pl-4 text-sm text-muted">{config.notice}</p>
      ) : null}

      <CheckboxField
        id={idFor("consent")}
        name="consent"
        checked={values.consent}
        onChange={(checked) => {
          setValues((prev) => ({ ...prev, consent: checked }));
          clearError("consent");
        }}
        errors={errors.consent}
      >
        {consentText}{" "}
        <Link href="/privacy" className="font-medium text-navy-900 underline underline-offset-2">
          Privacy policy
        </Link>
      </CheckboxField>

      <div>
        <Button type="submit" size="lg" disabled={submitting} aria-disabled={submitting}>
          {submitting ? "Sending…" : submitLabel}
        </Button>
        <p aria-live="polite" className="sr-only">
          {submitting ? "Sending your enquiry" : ""}
        </p>
      </div>
    </form>
  );
}
