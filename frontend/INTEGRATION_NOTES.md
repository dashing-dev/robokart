# Robokart — Frontend Integration Notes

Status: Phase 0. Nothing has been tested against the Django backend because no backend exists in this workspace yet.
Date: 2026-11-02

**Integration status legend:** `Not started` · `Built against mock` · `Contract agreed` · `Integrated (tested against real backend)`. A feature is never marked Integrated until it has been exercised against the actual API.

## 1. Decisions to agree with the backend team before protected flows

| # | Decision | Frontend recommendation | Needed by |
|---|---|---|---|
| D1 | **Deployment topology and auth** | Single site origin; Next `rewrites` forward `/api/v1/*` to Django; HTTP-only session cookie; CSRF per Django's mechanism. Fallback: separate origins with explicit CORS + `credentials: include`. Never wildcard origins with credentials; no tokens in `localStorage` | M6 (auth), but affects M1 client design |
| D2 | CSRF bootstrap | Backend states how the token is obtained (cookie vs endpoint) and the header name | M4 (orders) |
| D3 | Internal API URL for server rendering | Backend provides a URL reachable from the Next server (private network or same host) | M1 |
| D4 | OpenAPI schema location | Frontend generates types from it | First slice |
| D5 | Seed data | A few programs, products, one event, one service, one SaaS record, clearly marked demo | First slice |
| D6 | Media URLs | Absolute URLs, allowed host(s) for `next/image` `remotePatterns` | M1 |

## 2. Backend dependencies by milestone

| Milestone | Needs from backend | Mock until then? |
|---|---|---|
| M1 | Site settings (contact, social, approved claims — R5); programs list; events list; saas list (for homepage sections) | Yes, adapter + visible fixture banner |
| M2 | Programs detail incl. outcomes (R10); pages by slug (R6); `POST /inquiries/` schema (R12) | Yes |
| M3 | Services, SaaS, projects source (R11) | Yes |
| M4 | Products, categories (R9), multi-product fetch (R2), cart pricing (R1), order create/response (R3), error codes (R4), CSRF (D2), guest policy (R16) | Yes, **but checkout cannot be marked integrated** |
| M5 | Events/opportunities extra fields (R7), filters (R8), articles, submissions | Yes |
| M6 | Auth endpoints and `/auth/me/` shape (R13), `/me/*` payloads | Yes |
| M7 | Verification behaviour (R14), real-backend end-to-end | Contract tests only |

## 3. Business decisions for the Robokart team (do not guess)

From brief Part F, restated with how each affects the frontend:

1. **Guest vs registered checkout** — changes checkout and account flows.
2. **Payment methods at launch** — frontend shows only these; no placeholder provider UIs.
3. **Delivery areas and charges** — district/province selection and shipping line.
4. **Online enrollment vs inquiry-only** — program CTA is "Enquire" until confirmed.
5. **Student fields required** — affects account views only.
6. **Who issues/revokes certificates** — backend/admin concern; no frontend UI.
7. **Employee fields disclosed publicly** — verification page renders exactly what the API returns.
8. **Who publishes community content; whether community submissions are open** — controls whether `/community/submit` exists.
9. **SaaS products ready for listing** (names, URLs, status).
10. **Hosting and domain structure** — decides D1.
11. **Real photos, product images, course details, policies, approved statistics** — see FRONTEND_IMPLEMENTATION_PLAN §10.

Additional decisions raised by the frontend:

12. **Frontend admin UI?** Recommended: no; use Django Admin. If wanted, scope roles first.
13. **Logo vector / reversed version** (see plan §2).
14. **Social URLs** (only the handle `@robokartedu` is known).
15. **Correction/reporting contact for the community hub** (a dedicated address or `robokartedu@gmail.com`).

## 4. Content provenance rules (frontend)

- Claims taken from the supplied proposals (statistics, learning model, exhibition workflow) are treated as **editable and unconfirmed until the Robokart team approves them**. They are rendered only if delivered by the API flagged approved (R5), or, for static structural copy in `src/content/`, only after confirmation.
- Exhibition indicative cost ranges from the proposal are **not** published. CTA is "Request a quotation".
- Research directions (airboat, early warning, UAV/VTOL) are described as R&D, never as finished or deployed products.
- Demonstrations (flight, water, large machines) are described as subject to safety, venue and permissions.
- Event pages always show organizer, the official source link, last-checked date and the Robokart relationship.
- Verification pages show only API-returned fields and are marked `noindex`.

## 5. Security notes for the frontend

- No secrets in `NEXT_PUBLIC_*`. The server-only internal API URL is not prefixed.
- No tokens in `localStorage`. Cart storage contains only product IDs and quantities.
- No user-supplied HTML rendered unsanitised (API rich text is sanitised or rendered via a safe renderer — format to be confirmed with the backend).
- Frontend guards are UX only; backend permissions are authoritative.
- Public forms include an accessible honeypot/captcha mechanism **only as agreed with the backend (R12)**.
- Verification and account responses are served `no-store`.

## 6. Test plan hooks

- MSW handlers mirror the contract and include the error shapes in `API_CONTRACT.md` §1.
- Cart tests: add/update/remove, persistence of IDs only, stock rejection, price-change display, duplicate submit.
- Guard tests: protected routes redirect when signed out and show no data.
- Contract tests (M7): once OpenAPI exists, validate fixtures against it so mocks cannot drift.

## 7. Status board

| Area | Status |
|---|---|
| Public content (settings, pages, programs) | Built against mock/contract; programs list + detail pages and policy placeholders exist. Not tested against real backend |
| Catalogue | List, category and product pages built against PROPOSED query params (`search`, `category`, `ordering`, `page`) and an UNVERIFIED product/category shape (R8, R9). Not tested against real backend |
| Cart/orders | Cart (IDs + quantities in localStorage) and guest checkout built. Order response and idempotency undefined (R3). Not tested against real backend |
| Auth/account | Login, session guard, account overview, orders and student academy views built against PROPOSED payloads (R13, R22, R23). Not tested against real backend; cannot be marked integrated until D1/D2 are agreed |
| Academy (student) | Not started |
| Certificate/employee verification | Not started |
| Events/community | Events, opportunities, articles, hub and (flagged) submission form built. Opportunity/article shapes UNVERIFIED (R19-R21). Not tested against real backend |
| Inquiries | Form built against PROPOSED schema (API_CONTRACT §5a). Not tested against real backend |
| Services | Static content (R18 pending). Enquiry forms use the proposed inquiry schema (§5a) |
| SaaS showcase | List + detail pages built against the minimal `SaasProduct` type. Not tested against real backend (R17) |

## 8. Milestone 2 notes

Backend items M2 depends on (all still unconfirmed): R12 (inquiry schema, spam control, error shape for `details`), R10 (program learning outcomes, category, format; the detail page does not show outcomes until the API provides them), R6 (pages by slug; policy pages are placeholders until then), R8 (filter/pagination parameter names; the program audience filter is client-side for now), D6 (media host; program cover images use `unoptimized` until configured).

Content needing Robokart confirmation before launch (each file has a provenance header): `src/content/about.ts` (leadership listing permission/titles), `src/content/academy.ts` (partnership and exhibition wording, "independently registered" wording), `src/lib/inquiries/config.ts` (field set, consent wording), policy pages (real text).

## 9. Milestone 3 notes

Backend items M3 depends on: **R17** (SaaS detail endpoint and the fields in brief §5.9; the detail page finds a product in the first page of `/saas-products/` by slug), **R18** (`/services/` payload; services are static for now), **R11** (no projects endpoint; the R&D showcase is an honest empty state), **R12** (inquiry schema, shared with M2), **R7** (events relationship field, needed later for the Robokart-organised vs partner-managed labels described on `/events/management`).

Content needing Robokart confirmation (provenance headers in `src/content/engineering.ts`): the eight service summaries, the four "ways of working" definitions (mentoring / collaboration / prototyping / contracted development), the authorship and academic-outcome note, the research-direction wording, and the event-management copy. External product links are rendered only if they are http(s) URLs.

## 10. Milestone 4 notes (shop)

- Cart stores `{productId, slug, quantity}` only. Names, prices, stock and images are fetched fresh per line (one request per line; replace with one call when R2 exists). Totals shown are labelled estimates computed with BigInt decimal math for display only; they are never sent. The backend calculates the real total (R1).
- Checkout sends `{items:[{product_id, quantity}], customer, delivery_address, payment_method:"cash_on_delivery"}` to `POST /orders/`. Writes are never auto-retried. 4xx: "order was not placed" with field errors mapped from dotted keys (`customer.email`). Network/5xx: "we couldn't confirm" and the customer is told to contact us before retrying (no idempotency key, R3). The cart is cleared only after a 2xx.
- Confirmation is shown inline on `/checkout`, not on `/checkout/confirmation`, because the order response schema is unknown (R3) and there is no order lookup yet (M6). The reference shown is read defensively from `order_number | number | reference | id`.
- Decisions needed: guest checkout allowed? launch payment methods (only cash on delivery is shown, NEEDS CONFIRMATION), delivery charges, product description format (rendered as plain text), province list (free text with suggestions).
- Product images use `unoptimized` until media hosts are configured (D6).

## 11. Milestone 5 notes (community)

- Routes: `/community` (hub), `/community/events[/slug]`, `/community/opportunities[/slug]`, `/community/articles[/slug]`, `/community/submit`. `/events` and `/events/[slug]` permanently redirect to the community routes (the brief lists both); `/events/management` is unchanged and remains a separate service page.
- Filters (when: upcoming/past, scope: Nepal/international, category, format) live in the URL and are applied by the frontend over all pages of the list (R19). "Nepal" means `country` equals "Nepal" (case-insensitive). Categories offered are only those present in the data.
- Editorial integrity: every entry shows organiser, dates, "last checked" when provided, an http(s)-only official link (or says none was provided), and a report-a-correction mailto. Nothing is invented; missing fields are hidden or stated.
- Dates display in Nepal time until the API supplies an event timezone (R7). Upcoming/past is computed at render time and refreshes with the 2-minute revalidation.
- Submission form is OFF unless `NEXT_PUBLIC_COMMUNITY_SUBMISSIONS_ENABLED=true`; otherwise `/community/submit` points to the contact page. Success copy states the entry awaits editor review.
- Decisions needed: who publishes entries, whether public submissions are allowed (brief §16), canonical URL choice (`/community/events` vs `/events`), category vocabulary.

## 12. Milestone 6 notes (auth and account)

- Session: HTTP-only cookie set by the backend; the browser sends it with `credentials: "include"`. No token or password is stored by the frontend. `AuthProvider` is mounted only on `/login` and `/account/*`, so public pages never call `/auth/me/`.
- Guards are UX only. `/account/*` redirects signed-out visitors to `/login?next=...`; the backend enforces access on every `/me/*` endpoint. A 401 mid-session returns the visitor to login; a 403 or 404 shows "not available for your account".
- Account data is fetched from the browser (not during server rendering) because the session cookie is not forwarded to Next's server. If the team wants server-rendered account pages, D1 (same origin) must be agreed and cookie forwarding added.
- `?next=` is validated by `safeNext` (same-site absolute paths only) to prevent open redirects. Login failures show one message for every credential error. A rejected password is cleared from the field.
- CSRF is handled only in `src/lib/api/client.ts` using `csrf.ts`. With a cross-origin API the frontend cannot read the API's cookie, so same-origin deployment is required for writes (D1/D2, R22). This also applies to M4 checkout and inquiries once the backend enforces CSRF.
- Decisions needed: same-origin vs cross-origin (D1), CSRF mechanism (D2), login identifier (email or username), whether customers register themselves or stay guests (R16), roles list and what each may see, password reset and email verification.

## Integration audit update

See `../backend/INTEGRATION_AUDIT.md` in the combined integration-preview archive for verified route coverage, missing backend endpoints, applied frontend adapters, deployment environment settings, and test limitations. The frontend now uses the backend's JSON CSRF bootstrap and customer-only order contract. Payment-instructions/proof UI and customer registration UI remain unfinished.
