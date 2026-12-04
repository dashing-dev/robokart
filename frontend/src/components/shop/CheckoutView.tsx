"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { loginHref } from "@/lib/auth/redirect";
import { TextAreaField, TextField } from "@/components/forms/fields";
import { EmptyState } from "@/components/states/EmptyState";
import { Button } from "@/components/ui/Button";
import { submitOrder } from "@/lib/api/repositories/orders";
import type { OrderReceipt, PaymentMethod } from "@/lib/api/types/orders";
import { useCart } from "@/lib/cart/useCart";
import {
  PROVINCE_SUGGESTIONS,
  emptyCheckoutValues,
  validateCheckout,
  type CheckoutErrors,
  type CheckoutValues,
} from "@/lib/checkout/validate";
import { organization } from "@/content/organization";
import { pickReference } from "@/lib/shop/receipt";

type Outcome =
  | { kind: "idle" }
  | { kind: "rejected"; message: string } // 4xx: the order was NOT placed
  | { kind: "unknown" } // network / 5xx: we cannot tell whether it was placed
  | { kind: "placed"; receipt: OrderReceipt };

/**
 * Registered-customer checkout. The backend requires a session and an Idempotency-Key.
 * The same key is retained after an uncertain network/server result to prevent duplicate orders.
 */
export function CheckoutView() {
  const { lines, clear } = useCart();
  const { session } = useAuth();
  const router = useRouter();
  const idempotencyKey = useRef<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("qr_payment");
  const [values, setValues] = useState<CheckoutValues>(emptyCheckoutValues);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [outcome, setOutcome] = useState<Outcome>({ kind: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (session.status === "anonymous") router.replace(loginHref("/checkout"));
  }, [session.status, router]);

  const set = (key: keyof CheckoutValues) => (value: string) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  if (session.status === "loading" || session.status === "anonymous") {
    return <p role="status" className="py-8 text-muted">Checking your customer account…</p>;
  }
  if (session.status === "error") {
    return <p role="alert" className="py-8 text-signal-strong">We couldn't verify your sign-in. Please refresh and try again.</p>;
  }

  if (outcome.kind === "placed") {
    const reference = pickReference(outcome.receipt);
    return (
      <div role="status" className="border-t-2 border-navy-900 bg-soft p-8">
        <h2 className="font-display text-2xl font-semibold text-navy-900">Order received</h2>
        {reference ? (
          <p className="mt-3 text-ink">
            Your reference is <span className="font-mono font-semibold">{reference}</span>.
          </p>
        ) : null}
        <p className="mt-3 max-w-[56ch] text-ink">
          Thank you. Your order has been recorded. Payment status: {String(outcome.receipt.payment_status ?? "unpaid")}.
          The payment-instructions and payment-proof screens are not yet connected in this frontend. Please contact Robokart to arrange payment.
        </p>
        <div className="mt-6">
          <Button href="/shop" variant="secondary">
            Continue shopping
          </Button>
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <EmptyState
        title="Your cart is empty."
        action={
          <Button href="/shop" variant="secondary">
            Browse the shop
          </Button>
        }
      >
        Add products before checking out.
      </EmptyState>
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;

    const found = validateCheckout(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setOutcome({ kind: "idle" });
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    setOutcome({ kind: "idle" });

    if (!idempotencyKey.current) idempotencyKey.current = crypto.randomUUID();
    const result = await submitOrder({
      items: lines.map((l) => ({ product_id: l.productId, quantity: l.quantity })),
      customer: {
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
      },
      delivery_address: {
        address_line: values.address_line.trim(),
        city: values.city.trim(),
        district: values.district.trim(),
        province: values.province.trim(),
        notes: values.notes.trim(),
      },
      payment_method: paymentMethod,
    }, idempotencyKey.current);

    inFlight.current = false;
    setSubmitting(false);

    if (result.ok) {
      idempotencyKey.current = null;
      clear();
      setOutcome({ kind: "placed", receipt: result.data });
      return;
    }

    const error = result.error;
    if (error.status >= 400 && error.status < 500) {
      // A definite rejection did not create an order; the next corrected attempt gets a new key.
      idempotencyKey.current = null;
      setErrors(error.fieldErrors);
      setOutcome({
        kind: "rejected",
        message: error.message || "The order could not be placed.",
      });
    } else {
      setOutcome({ kind: "unknown" });
    }
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  const e = (key: string) => errors[key];
  const errorCount = Object.keys(errors).length;

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-10">
      <div ref={summaryRef} tabIndex={-1} className="outline-none" aria-live="polite">
        {outcome.kind === "rejected" ? (
          <div role="alert" className="border border-signal bg-signal-tint p-5">
            <p className="font-semibold text-navy-900">Your order was not placed.</p>
            <p className="mt-1 text-ink">{outcome.message}</p>
            <p className="mt-3">
              <Link href="/cart" className="font-medium text-navy-900 underline underline-offset-4">
                Review your cart
              </Link>
            </p>
          </div>
        ) : null}
        {outcome.kind === "unknown" ? (
          <div role="alert" className="border border-signal bg-signal-tint p-5">
            <p className="font-semibold text-navy-900">
              We couldn&rsquo;t confirm whether your order was placed.
            </p>
            <p className="mt-1 text-ink">
              Please contact us before trying again, so you are not charged twice: call{" "}
              <a className="underline underline-offset-4" href={organization.phoneHref}>
                {organization.phone}
              </a>{" "}
              or email{" "}
              <a className="underline underline-offset-4" href={organization.emailHref}>
                {organization.email}
              </a>
              .
            </p>
          </div>
        ) : null}
        {outcome.kind === "idle" && errorCount > 0 ? (
          <p role="alert" className="font-medium text-signal-strong">
            Error: please fix the {errorCount} highlighted {errorCount === 1 ? "field" : "fields"}{" "}
            below.
          </p>
        ) : null}
      </div>

      <fieldset className="space-y-5">
        <legend className="label-mono mb-4 text-muted">Your details</legend>
        <TextField
          id="co-name"
          name="name"
          label="Full name"
          required
          autoComplete="name"
          value={values.name}
          onChange={set("name")}
          errors={e("customer.name")}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="co-email"
            name="email"
            label="Email"
            type="email"
            required
            autoComplete="email"
            value={values.email}
            onChange={set("email")}
            errors={e("customer.email")}
          />
          <TextField
            id="co-phone"
            name="phone"
            label="Phone"
            type="tel"
            inputMode="tel"
            required
            autoComplete="tel"
            value={values.phone}
            onChange={set("phone")}
            errors={e("customer.phone")}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="label-mono mb-4 text-muted">Delivery address</legend>
        <TextField
          id="co-address"
          name="address_line"
          label="Street address"
          required
          autoComplete="street-address"
          value={values.address_line}
          onChange={set("address_line")}
          errors={e("delivery_address.address_line")}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="co-city"
            name="city"
            label="City"
            required
            autoComplete="address-level2"
            value={values.city}
            onChange={set("city")}
            errors={e("delivery_address.city")}
          />
          <TextField
            id="co-district"
            name="district"
            label="District"
            required
            value={values.district}
            onChange={set("district")}
            errors={e("delivery_address.district")}
          />
        </div>
        <div>
          <TextField
            id="co-province"
            name="province"
            label="Province"
            required
            value={values.province}
            onChange={set("province")}
            errors={e("delivery_address.province")}
            hint="Start typing or pick a suggestion."
            list="co-province-list"
          />
          <datalist id="co-province-list">
            {PROVINCE_SUGGESTIONS.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </div>
        <TextAreaField
          id="co-notes"
          name="notes"
          label="Delivery notes"
          rows={3}
          maxLength={500}
          value={values.notes}
          onChange={set("notes")}
          errors={e("delivery_address.notes")}
        />
      </fieldset>

      <fieldset>
        <legend className="label-mono mb-4 text-muted">Payment method</legend>
        <label htmlFor="co-payment" className="mb-2 block text-sm font-medium text-navy-900">Choose how you will pay</label>
        <select
          id="co-payment"
          value={paymentMethod}
          onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
          className="w-full border border-rule bg-white px-4 py-3 text-ink"
        >
          <option value="qr_payment">QR payment</option>
          <option value="bank_transfer">Bank transfer</option>
        </select>
        <p className="mt-2 text-sm text-muted">Payment is verified manually. Submitting an order does not mark it as paid.</p>
      </fieldset>

      <div>
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? "Placing order…" : "Place order"}
        </Button>
        <p className="mt-3 text-sm text-muted">
          The final total is calculated by Robokart.{" "}
          <Link href="/cart" className="underline underline-offset-4">
            Back to cart
          </Link>
        </p>
      </div>
    </form>
  );
}
