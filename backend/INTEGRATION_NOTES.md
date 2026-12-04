# Integration Notes — Backend ↔ Frontend

Relay this file and `API_CONTRACT.md` to the frontend Claude account (the two accounts do not share files). The user is the courier; keep both copies in sync and bump the contract changelog on every change.

## What the frontend can rely on now (draft contract only)

Nothing is live yet. Until Milestone 1 ships a running API, the frontend should use an **isolated mock adapter** built from `API_CONTRACT.md` shapes, clearly labelled as mock, as the brief requires.

## Authentication handshake (needs agreement before protected pages)

- Proposed: **session cookie + CSRF**, `fetch(..., { credentials: "include" })`, `X-CSRFToken` header on unsafe methods, fetched via `GET /auth/csrf/`.
- Requires frontend and API to be **same-site** (shared registrable domain or one proxied origin). If hosting is on unrelated domains this changes to JWT-in-HttpOnly-cookie; decide with the hosting question (OPEN_DECISIONS #11) **before** the frontend builds login.
- Local dev: frontend `http://localhost:3000`, backend `http://localhost:8000`. These are different origins but the same site (`localhost`), so cookies work; CORS and CSRF trusted origins list `http://localhost:3000`.
- Server-side rendering in Next.js: if pages fetch authenticated data on the server, the Next server must forward the user's `Cookie` header. Public pages need no credentials.

## Hosting topology (decided 2026-11-03): Netlify frontend + cPanel backend, own domain

- Use **subdomains of the same registrable domain**: `www.<domain>` (or apex) on Netlify and `api.<domain>` on cPanel. Session cookies then stay same-site; no token juggling.
- Backend env: `SESSION_COOKIE_DOMAIN=.<domain>`, `CSRF_COOKIE_DOMAIN=.<domain>`, `CORS_ALLOWED_ORIGINS=https://www.<domain>`, `CSRF_TRUSTED_ORIGINS=https://www.<domain>`, `FRONTEND_BASE_URL=https://www.<domain>`.
- Frontend env: `NEXT_PUBLIC_API_BASE_URL=https://api.<domain>/api/v1`.
- **Netlify deploy previews / `*.netlify.app` are a different site**: login cookies will not work there. Test authenticated flows on the real domain or locally; public pages work from a preview only if its origin is added to `CORS_ALLOWED_ORIGINS` (never `*`).
- Call the API directly with `credentials: "include"`; do not proxy through Netlify functions/rewrites.

## Rules the frontend must follow (backend-enforced anyway)

1. Send product/variant IDs and quantities only; never prices or totals. Render the totals returned by the backend.
2. Send an `Idempotency-Key` (new UUID per checkout attempt, reuse on retry/double-click) with `POST /orders/`.
3. Handle `400 insufficient_stock` by showing which items changed; cart state is a convenience, not truth.
4. A payment "success" screen must read `payment_status` from the order; there is no client-confirmed payment.
5. Treat unknown fields as ignorable and never depend on field order.
6. Treat IDs as opaque strings.
7. For verification pages, display exactly what the API returns; `valid:false` states (revoked/superseded/inactive) need their own UI; 404 means "not found".
8. Use `robokart_relationship` to label events (organized by Robokart vs external listing vs managed for a partner) and always show `organizer`, `official_url`, `source_checked_at` when present.
9. Missing price on programs means "Enquire".
10. Include the honeypot field (`website`, hidden, empty) on inquiry and submission forms.

## Env variables the frontend needs

`NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. No secrets in `NEXT_PUBLIC_*`.
Backend side: `FRONTEND_BASE_URL` (QR/verification URLs), `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`.

## Type generation

OpenAPI at `/api/schema/` (YAML/JSON) once Milestone 1 is running; I'll also commit a snapshot `openapi.yaml` per milestone so the frontend can run `openapi-typescript` without a live server.

## Live now (Milestone 4, pending first local run)

Everything below plus the shop: `/categories/`, `/products/`, `/payment-methods/`, `POST /orders/`, `/me/orders/…` (incl. Pay now + screenshot upload), `/auth/register|password-reset|change-password`. **`API_CONTRACT.md` section 15 is the shop contract.** Checkout recipe for the frontend:
1. Require login (redirect to login/register). Fetch CSRF first for register/login.
2. Create a new `Idempotency-Key` (UUID) when the checkout page opens; reuse it for retries/double clicks.
3. `POST /orders/` with ids + quantities only; show the backend's totals.
4. On **Pay now** call `payment-instructions`; show `qr_image_url` or, when `is_placeholder`, your placeholder image (this is the only place it appears); show `bank_details` for bank transfer.
5. Upload the screenshot (multipart) → show "payment under verification". Poll/refresh the order to see `payment_status`.
6. Show backend `status`/`payment_status`/`shipment`; never infer payment from navigation.
Product/variant IDs arrive as strings in product payloads; send them as integers in the order body.

## Earlier: Milestone 3

Everything from Milestone 2 plus: `/verify/certificates/{code}/` (+ `/qr/`), `/verify/employees/{code}/` (+ `/qr/`), `/me/certificates/`. Frontend verification routes expected by the QR codes: `/verify/certificate?code=` and `/verify/employee?code=`. See `API_CONTRACT.md` section 14.

Payments: **no gateway integration**. Checkout will use `payment_method: "qr_payment"`; the placeholder QR appears only after the customer clicks **Pay now** (contract section 4). Build the checkout against that flow.

## Earlier: Milestone 2

Public: `/health/`, `/site/settings/`, `/pages/`, `/programs/`. Auth: `/auth/csrf|login|logout|me/`. Student self-service: `/me/profile|enrollments|batches|attendance/`. Staff API under `/admin/…` (`API_CONTRACT.md` section 13). Django Admin is the primary internal tool.

## Planned order of working slices

1. Site settings, pages, programs (Milestone 1) — first live endpoints.
2. Product catalogue read-only (early Milestone 4, or earlier on request).
3. Auth + orders.
4. Academy `/me/*`.
5. Certificate + employee verification.
6. Events/community/submissions.
7. Inquiries, services, SaaS.

## Open items that block specific frontend work

- Checkout is **login-required**; payments are manual (QR screenshot or bank transfer) until merchant accounts exist (OPEN_DECISIONS #2, #15, #17).
- Delivery area/charges display: decision #3.
- "Enroll" vs "Enquire" CTAs: decision #4.
- Employee verification page fields: decision #7.
- Community submission form visibility: decision #9.

## Integration audit update

See `INTEGRATION_AUDIT.md` for the comparison against the supplied Next.js frontend. The frontend's CSRF bootstrap and order submission have been patched to match this backend. Several public-content routes called by the frontend (events, opportunities, articles, services, SaaS products, inquiries and community submissions) are not implemented in this backend snapshot.
