"use client";

import { useRef, useState, type FormEvent } from "react";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/Button";
import { submitCommunityEntry } from "@/lib/api/repositories/community";
import type { SubmissionKind } from "@/lib/api/types/community";
import {
  buildSubmissionRequest,
  emptySubmission,
  validateSubmission,
  type SubmissionErrors,
  type SubmissionValues,
} from "@/lib/community/submission";

/**
 * Suggest an entry for the community hub. Submissions are PENDING review: the success message
 * says so and nothing is shown publicly. Field names are the frontend's proposal (R21).
 */
export function SubmissionForm() {
  const [values, setValues] = useState<SubmissionValues>(emptySubmission);
  const [errors, setErrors] = useState<SubmissionErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [honeypot, setHoneypot] = useState("");
  const inFlight = useRef(false);
  const summaryRef = useRef<HTMLDivElement>(null);

  const set =
    <K extends keyof SubmissionValues>(key: K) =>
    (value: SubmissionValues[K]) =>
      setValues((prev) => ({ ...prev, [key]: value }));
  const text = (key: keyof SubmissionValues) => (value: string) =>
    setValues((prev) => ({ ...prev, [key]: value }));
  const focusSummary = () => requestAnimationFrame(() => summaryRef.current?.focus());

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;
    if (honeypot) {
      setStatus("success");
      return;
    }
    const found = validateSubmission(values);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) {
      focusSummary();
      return;
    }

    inFlight.current = true;
    setStatus("submitting");
    const result = await submitCommunityEntry(buildSubmissionRequest(values));
    inFlight.current = false;

    if (result.ok) {
      setStatus("success");
      return;
    }
    setStatus("idle");
    const error = result.error;
    if (error.isValidation && Object.keys(error.fieldErrors).length > 0) {
      setErrors(error.fieldErrors);
      setFormError("Please correct the highlighted fields.");
    } else if (error.isRateLimited) {
      setFormError(
        "You've sent several suggestions in a short time. Please wait a few minutes and try again.",
      );
    } else {
      setFormError(
        "Your suggestion may not have been sent. Your answers are still here. Please try again, or contact us.",
      );
    }
    focusSummary();
  }

  if (status === "success") {
    return (
      <div role="status" className="border border-navy-900 bg-navy-50 p-6">
        <p className="font-display text-xl font-bold text-navy-900">
          Thank you. We received your suggestion.
        </p>
        <p className="mt-2 max-w-[56ch] text-ink">
          It is now waiting for review. An editor will check it against the official source before
          anything is published, and it may be edited or declined.
        </p>
        <div className="mt-5">
          <Button
            variant="secondary"
            onClick={() => {
              setValues(emptySubmission());
              setErrors({});
              setStatus("idle");
            }}
          >
            Suggest another
          </Button>
        </div>
      </div>
    );
  }

  const count = Object.keys(errors).length;
  const submitting = status === "submitting";
  const e = (key: string) => errors[key];

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-10">
      <div ref={summaryRef} tabIndex={-1} className="outline-none" aria-live="polite">
        {formError ? (
          <p
            role="alert"
            className="border border-signal bg-signal-tint p-4 font-medium text-navy-900"
          >
            {formError}
          </p>
        ) : count > 0 ? (
          <p role="alert" className="font-medium text-signal-strong">
            Error: please fix the {count} highlighted {count === 1 ? "field" : "fields"} below.
          </p>
        ) : null}
      </div>

      <fieldset className="space-y-5">
        <legend className="label-mono mb-4 text-muted">The entry</legend>
        <SelectField
          id="sub-kind"
          name="kind"
          label="What are you suggesting?"
          value={values.kind}
          onChange={(v) => set("kind")(v as SubmissionKind)}
          options={[
            { value: "event", label: "An event" },
            { value: "opportunity", label: "An opportunity (scholarship, internship, programme)" },
          ]}
          required
        />
        <TextField
          id="sub-title"
          name="title"
          label="Title"
          required
          maxLength={200}
          value={values.title}
          onChange={text("title")}
          errors={e("title")}
        />
        <TextAreaField
          id="sub-summary"
          name="summary"
          label="Short summary"
          required
          rows={3}
          maxLength={500}
          value={values.summary}
          onChange={text("summary")}
          errors={e("summary")}
        />
        <TextAreaField
          id="sub-description"
          name="description"
          label="Details"
          rows={5}
          maxLength={5000}
          hint="Only what the official source says. Please don't guess dates, fees or eligibility."
          value={values.description}
          onChange={text("description")}
          errors={e("description")}
        />
        <TextField
          id="sub-category"
          name="category"
          label="Category"
          hint="For example competition, hackathon, workshop, scholarship."
          value={values.category}
          onChange={text("category")}
          errors={e("category")}
        />
        <TextField
          id="sub-organizer"
          name="organizer"
          label="Organiser"
          required
          value={values.organizer}
          onChange={text("organizer")}
          errors={e("organizer")}
        />
        <TextField
          id="sub-url"
          name="official_url"
          label="Official page or source link"
          required
          hint="The organiser's own page, starting with https://"
          value={values.official_url}
          onChange={text("official_url")}
          errors={e("official_url")}
        />
        <TextAreaField
          id="sub-eligibility"
          name="eligibility"
          label="Eligibility and participation"
          rows={3}
          value={values.eligibility}
          onChange={text("eligibility")}
          errors={e("eligibility")}
        />
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="label-mono mb-4 text-muted">Where and when</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="sub-country"
            name="country"
            label="Country"
            required
            value={values.country}
            onChange={text("country")}
            errors={e("country")}
          />
          <SelectField
            id="sub-mode"
            name="location_type"
            label="Format"
            value={values.location_type}
            onChange={(v) => set("location_type")(v === "online" ? "online" : "physical")}
            options={[
              { value: "physical", label: "In person" },
              { value: "online", label: "Online" },
            ]}
            required
          />
        </div>
        <TextField
          id="sub-location"
          name="location"
          label="Venue and city"
          required={values.location_type === "physical"}
          value={values.location}
          onChange={text("location")}
          errors={e("location")}
        />
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField
            id="sub-start"
            name="starts_at"
            label="Start date"
            placeholder="YYYY-MM-DD"
            inputMode="text"
            value={values.starts_at}
            onChange={text("starts_at")}
            errors={e("starts_at")}
          />
          <TextField
            id="sub-end"
            name="ends_at"
            label="End date"
            placeholder="YYYY-MM-DD"
            value={values.ends_at}
            onChange={text("ends_at")}
            errors={e("ends_at")}
          />
          <TextField
            id="sub-deadline"
            name="deadline"
            label="Deadline"
            placeholder="YYYY-MM-DD"
            value={values.deadline}
            onChange={text("deadline")}
            errors={e("deadline")}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="label-mono mb-4 text-muted">About you</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="sub-name"
            name="submitter_name"
            label="Your name"
            required
            autoComplete="name"
            value={values.submitter_name}
            onChange={text("submitter_name")}
            errors={e("submitter_name")}
          />
          <TextField
            id="sub-email"
            name="submitter_email"
            label="Your email"
            type="email"
            required
            autoComplete="email"
            value={values.submitter_email}
            onChange={text("submitter_email")}
            errors={e("submitter_email")}
          />
        </div>
        <CheckboxField
          id="sub-consent"
          name="consent"
          checked={values.consent}
          onChange={set("consent")}
          errors={e("consent")}
        >
          I understand this is a suggestion for review, and Robokart may contact me at this email
          about it.
        </CheckboxField>
      </fieldset>

      {/* Honeypot: hidden from people and assistive tech; never sent. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Leave this empty
          <input
            type="text"
            name="company_website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(ev) => setHoneypot(ev.target.value)}
          />
        </label>
      </div>

      <Button type="submit" size="lg" disabled={submitting}>
        {submitting ? "Sending…" : "Send suggestion"}
      </Button>
    </form>
  );
}
