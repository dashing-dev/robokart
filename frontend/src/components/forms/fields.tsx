import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const controlClass =
  "block w-full min-h-11 rounded-[2px] border border-rule-strong bg-white px-3 py-2.5 text-ink " +
  "placeholder:text-muted/80 hover:border-navy-700 aria-[invalid=true]:border-signal aria-[invalid=true]:border-2";

export function describedBy(id: string, hasHint: boolean, hasError: boolean): string | undefined {
  const ids = [hasHint ? `${id}-hint` : null, hasError ? `${id}-error` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

/**
 * Label + hint + error wrapper. Errors are announced via aria-describedby on the control and are
 * prefixed with the word "Error" so they never rely on colour alone.
 */
export function FieldShell({
  id,
  label,
  required,
  hint,
  errors,
  children,
  className,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  errors?: string[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-semibold text-navy-900">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-signal-strong">
            {" "}
            *
          </span>
        ) : (
          <span className="font-normal text-muted"> (optional)</span>
        )}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="mb-2 text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {children}
      {errors && errors.length > 0 ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-signal-strong">
          <span className="font-semibold">Error: </span>
          {errors.join(" ")}
        </p>
      ) : null}
    </div>
  );
}

interface BaseFieldProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  hint?: string;
  errors?: string[];
  className?: string;
}

export function TextField({
  id,
  name,
  label,
  value,
  onChange,
  required,
  hint,
  errors,
  className,
  type = "text",
  autoComplete,
  placeholder,
  maxLength,
  inputMode,
  list,
}: BaseFieldProps & {
  list?: string;
  type?: "text" | "email" | "tel";
  autoComplete?: string;
  placeholder?: string;
  maxLength?: number;
  inputMode?: "text" | "email" | "tel";
}) {
  const hasError = Boolean(errors?.length);
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      hint={hint}
      errors={errors}
      className={className}
    >
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        aria-required={required || undefined}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy(id, Boolean(hint), hasError)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        maxLength={maxLength}
        inputMode={inputMode}
        list={list}
        className={controlClass}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  id,
  name,
  label,
  value,
  onChange,
  required,
  hint,
  errors,
  className,
  rows = 5,
  maxLength,
}: BaseFieldProps & { rows?: number; maxLength?: number }) {
  const hasError = Boolean(errors?.length);
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      hint={hint}
      errors={errors}
      className={className}
    >
      <textarea
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        aria-required={required || undefined}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy(id, Boolean(hint), hasError)}
        rows={rows}
        maxLength={maxLength}
        className={cn(controlClass, "resize-y leading-relaxed")}
      />
    </FieldShell>
  );
}

export function SelectField({
  id,
  name,
  label,
  value,
  onChange,
  required,
  hint,
  errors,
  className,
  options,
}: BaseFieldProps & { options: { value: string; label: string }[] }) {
  const hasError = Boolean(errors?.length);
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      hint={hint}
      errors={errors}
      className={className}
    >
      <select
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy(id, Boolean(hint), hasError)}
        className={controlClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function CheckboxField({
  id,
  name,
  checked,
  onChange,
  errors,
  children,
}: {
  id: string;
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  errors?: string[];
  children: ReactNode;
}) {
  const hasError = Boolean(errors?.length);
  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          id={id}
          name={name}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy(id, false, hasError)}
          className="mt-1 size-5 shrink-0 rounded-[2px] border-rule-strong accent-navy-900"
        />
        <label htmlFor={id} className="text-[0.9375rem] text-ink">
          {children}
        </label>
      </div>
      {hasError ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-signal-strong">
          <span className="font-semibold">Error: </span>
          {errors?.join(" ")}
        </p>
      ) : null}
    </div>
  );
}
