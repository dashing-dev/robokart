"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { safeNext } from "@/lib/auth/redirect";
import { useAuth } from "./AuthProvider";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const { session, signIn, retry } = useAuth();
  const target = safeNext(next);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const summary = useRef<HTMLDivElement>(null);

  // Already signed in (for example, opened /login by hand): go where they were headed.
  useEffect(() => {
    if (session.status === "authenticated") router.replace(target);
  }, [session.status, router, target]);

  if (session.status === "loading" || session.status === "authenticated") {
    return <Skeleton className="h-64 max-w-md" />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;
    const found: Record<string, string[]> = {};
    if (!email.trim()) found.email = ["Enter your email address."];
    else if (!EMAIL.test(email.trim())) found.email = ["Enter a valid email address."];
    if (!password) found.password = ["Enter your password."];
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    const result = await signIn({ email: email.trim(), password });
    inFlight.current = false;
    setSubmitting(false);

    if (result.ok) {
      router.replace(target);
      return;
    }
    const error = result.error;
    setPassword(""); // Never keep a rejected password in the field.
    if (error.isRateLimited) {
      setFormError("Too many sign-in attempts. Please wait a few minutes and try again.");
    } else if (error.isNetwork || error.status >= 500) {
      setFormError("We couldn't reach the server, so you are not signed in. Please try again.");
    } else {
      // One message for every credential failure so the form never reveals which accounts exist.
      setFormError("The email or password is not correct.");
    }
    requestAnimationFrame(() => summary.current?.focus());
  }

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-md space-y-6">
      {session.status === "error" ? (
        <p role="status" className="border border-rule-strong bg-soft p-4 text-sm text-ink">
          We couldn&rsquo;t check whether you are already signed in.{" "}
          <button
            type="button"
            onClick={retry}
            className="font-medium text-navy-900 underline underline-offset-4"
          >
            Check again
          </button>
        </p>
      ) : null}
      <div ref={summary} tabIndex={-1} className="outline-none" aria-live="polite">
        {formError ? (
          <p
            role="alert"
            className="border border-signal bg-signal-tint p-4 font-medium text-navy-900"
          >
            {formError}
          </p>
        ) : null}
      </div>
      <TextField
        id="login-email"
        name="email"
        label="Email"
        type="email"
        required
        autoComplete="username"
        value={email}
        onChange={setEmail}
        errors={errors.email}
      />
      <PasswordField value={password} onChange={setPassword} errors={errors.password} />
      <Button type="submit" size="lg" disabled={submitting}>
        {submitting ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-sm text-muted">
        Accounts are set up by Robokart for students and customers. Need access or can&rsquo;t sign
        in?{" "}
        <Link href="/contact" className="font-medium text-navy-900 underline underline-offset-4">
          Contact us
        </Link>
        .
      </p>
    </form>
  );
}

function PasswordField({
  value,
  onChange,
  errors,
}: {
  value: string;
  onChange: (v: string) => void;
  errors?: string[];
}) {
  const [show, setShow] = useState(false);
  const hasError = Boolean(errors?.length);
  return (
    <div>
      <label
        htmlFor="login-password"
        className="mb-1.5 block text-[0.9375rem] font-semibold text-navy-900"
      >
        Password
        <span aria-hidden="true" className="text-signal-strong">
          {" "}
          *
        </span>
      </label>
      <div className="flex">
        <input
          id="login-password"
          name="password"
          type={show ? "text" : "password"}
          autoComplete="current-password"
          required
          aria-required="true"
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? "login-password-error" : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="block min-h-11 w-full rounded-l-[2px] border border-rule-strong bg-white px-3 py-2.5 text-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-signal"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-pressed={show}
          className="min-h-11 shrink-0 rounded-r-[2px] border border-l-0 border-rule-strong bg-white px-3 text-sm font-medium text-navy-900 hover:bg-soft"
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
      {hasError ? (
        <p id="login-password-error" className="mt-1.5 text-sm font-medium text-signal-strong">
          <span className="font-semibold">Error: </span>
          {errors?.join(" ")}
        </p>
      ) : null}
    </div>
  );
}
