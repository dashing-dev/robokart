# Robokart — Frontend-Facing API Contract

Status: **DRAFT — mirrors the shared brief (Part C §11–15). Not yet verified against a running backend.**
Date: 2026-11-02
Owner of truth: the **backend** (`API_CONTRACT.md` + OpenAPI schema there). This file records what the frontend *expects*. If the two disagree, the backend's published contract wins and this file is updated.

## How to read this document

Every shape is tagged:

| Tag | Meaning |
|---|---|
| **[BRIEF]** | Stated explicitly in the shared brief |
| **[EXAMPLE]** | Illustrative example in the brief (§15); fields may change |
| **[UNSPECIFIED]** | Brief names the endpoint but gives no payload. Frontend will **not** assume fields; types stay minimal until the backend publishes them |
| **[REQUEST]** | Not in the brief. A request to the backend team, **not an assumption**. Frontend will not build against it until accepted |
| **[PROPOSED]** | Frontend-side convention the backend must confirm |

Frontend rules: no invented endpoints, no invented response fields, no business logic. Until the OpenAPI schema exists, TypeScript types live in `src/lib/api/types/` and are marked `// UNVERIFIED`. When the schema exists, types are generated from it (`openapi-typescript`) and hand-written ones are deleted.

## 1. Conventions

| Topic | Convention | Tag |
|---|---|---|
| Base URL (local) | `http://localhost:8000`, prefix `/api/v1/` | BRIEF |
| Browser env | `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1` | BRIEF |
| Server-only env | `API_INTERNAL_BASE_URL` (no `NEXT_PUBLIC_`) | PROPOSED |
| Format | UTF-8 JSON | BRIEF |
| Timestamps | ISO 8601 with offset (e.g. `2027-01-15T09:00:00+05:45`) | BRIEF |
| Dates | `YYYY-MM-DD` | BRIEF |
| Money | Decimal **strings** (`"650.00"`) plus `currency: "NPR"`. Frontend never converts to float for arithmetic | BRIEF |
| IDs | Strings in frontend types | BRIEF |
| Pagination | `{ count, next, previous, results }` | BRIEF |
| Errors | `{ detail, code, errors? }` | BRIEF |
| No tracebacks to clients | | BRIEF |

### Pagination
```json
{ "count": 42, "next": "https://example.test/api/v1/products/?page=2", "previous": null, "results": [] }
```
Frontend follows `next`/`previous` URLs as given and does not rebuild them. Page-size and page-number parameter names: **[UNSPECIFIED]** (DRF default `page` / `page_size` assumed only for typing; to be confirmed).

### Errors
```json
{
  "detail": "Please correct the highlighted fields.",
  "code": "validation_error",
  "errors": { "email": ["Enter a valid email address."] }
}
```
Frontend parses into `ApiError { status, code, detail, fieldErrors }`.

| Situation | Frontend behaviour |
|---|---|
| `validation_error` (400) | Map `errors` to fields; show an error summary with focus management |
| 401 | Treat as signed out; redirect to login from guarded routes |
| 403 | "You don't have access" state; never show the data |
| 404 | `notFound()` for detail pages |
| 429 | Message with retry hint; no auto-retry of writes |
| 5xx / network | Error state with retry; GETs retried with bounded backoff, **writes never auto-retried** |
| Unknown `code` | Fall back to `detail`; do not branch on unlisted codes |

The full list of stable error `code` values is **[UNSPECIFIED]** and is requested from the backend.

## 2. Authentication (decision pending — see INTEGRATION_NOTES §1)

Endpoints **[BRIEF]**: `POST /auth/login/`, `POST /auth/logout/`, `GET /auth/me/`. Password reset and registration only if the product flow needs them.

Frontend position **[PROPOSED]**: HTTP-only session cookie, same-site via a single origin (Next `rewrites` forward `/api/v1/*`), CSRF token handling per Django's approach, no tokens in `localStorage`. Login request/response shapes, CSRF bootstrap mechanism, session expiry behaviour and the shape of `/auth/me/` (including how roles are returned) are **[UNSPECIFIED]**.

Route guards in the frontend are UX only.

## 3. Endpoint map and status

### Public content
| Method & path | Auth | Used by | Payload status |
|---|---|---|---|
| `GET /site/settings/` | public | header/footer, contact details, social, home credibility | **UNSPECIFIED** (stat/claim fields **REQUEST**, §4) |
| `GET /pages/` | public | about, policies, partnership/exhibition copy | **UNSPECIFIED** (lookup by slug **REQUEST**) |
| `GET /programs/` | public | programs list, home | **EXAMPLE** |
| `GET /programs/{slug}/` | public | program detail | **EXAMPLE** |
| `GET /services/` | public | engineering services | **UNSPECIFIED** |
| `GET /saas-products/` | public | software showcase | **UNSPECIFIED** (fields listed in brief §5.9) |
| `GET /articles/`, `/articles/{slug}/` | public | news and announcements | **UNSPECIFIED** |

### Inquiries
| Method & path | Auth | Notes |
|---|---|---|
| `POST /inquiries/` | public (throttled) | Types per brief §5.10: course interest, institutional partnership, exhibition, event management, project development, hardware/software solution, general. Field set per type **UNSPECIFIED**. |
| `GET/PATCH /admin/inquiries/…` | staff | Not consumed by this frontend initially |

### Shop
| Method & path | Auth | Payload status |
|---|---|---|
| `GET /products/` | public | **EXAMPLE** product; filter/sort/search params **UNSPECIFIED** |
| `GET /products/{slug}/` | public | **EXAMPLE** |
| `GET /categories/` | public | **UNSPECIFIED** (subcategory tree shape needed) |
| `POST /orders/` | public or customer (guest policy open) | Request **EXAMPLE** (below); response **UNSPECIFIED** |
| `GET /me/orders/`, `/me/orders/{id}/` | customer | **UNSPECIFIED** |

### Academy (authenticated)
`GET /me/profile/`, `/me/enrollments/`, `/me/batches/`, `/me/attendance/` — all **UNSPECIFIED**. Frontend renders only what is returned.

### Verification (public, throttled, never cached)
| Method & path | Payload status |
|---|---|
| `GET /verify/certificates/{verification_code}/` | **EXAMPLE** (below) |
| `GET /verify/employees/{verification_code}/` | **UNSPECIFIED**; brief §5.4 lists candidate fields: name, approved photo, designation, organization, status, result + date checked |

### Events and community
| Method & path | Auth | Payload status |
|---|---|---|
| `GET /events/`, `/events/{slug}/` | public | **EXAMPLE** event. Robokart-relationship field **REQUEST** |
| `GET /opportunities/`, `/opportunities/{slug}/` | public | **UNSPECIFIED** |
| `POST /community/submissions/` | public/user | **UNSPECIFIED**. Must enter a moderation queue (brief §5.8) |

## 4. Illustrative payloads (from brief §15 — types not final)

**Product** `[EXAMPLE]`
```json
{
  "id": "prod_123", "name": "ESP32 Development Board", "slug": "esp32-development-board",
  "sku": "RB-ESP32-001", "short_description": "…", "description": "…",
  "price": "650.00", "currency": "NPR", "stock_status": "in_stock", "available_quantity": 12,
  "images": [{ "url": "https://media.example.test/products/esp32.jpg", "alt": "…" }],
  "specifications": [{ "name": "Wireless", "value": "Wi-Fi and Bluetooth" }]
}
```
Not shown in the example and therefore **not assumed**: variants, category reference, compare-at/discount price, weight.

**Program** `[EXAMPLE]`: `id, title, slug, summary, description, audience[], duration, delivery_modes[], status, cover_image{url,alt}, enrollment_cta`. Not in the example and **not assumed**: learning outcomes, category, format detail, prerequisites, schedule, fees. (The brief says program detail needs learning outcomes — requested below.)

**Community event** `[EXAMPLE]`: `id, title, slug, summary, description, category, organizer, location_type, country, location, starts_at, ends_at, registration_deadline, official_url, status, source_checked_at`. Tags, eligibility notes, cover image and timezone are listed in brief §5.8 but absent from the example.

**Order creation request** `[EXAMPLE]`
```json
{
  "items": [{ "product_id": "prod_123", "quantity": 2 }],
  "customer": { "name": "…", "email": "…", "phone": "…" },
  "delivery_address": { "address_line": "…", "city": "…", "district": "…", "province": "…", "notes": "" },
  "payment_method": "cash_on_delivery"
}
```
The client sends **no** prices, totals, discounts, shipping or stock status.

**Certificate verification response** `[EXAMPLE]`
```json
{ "valid": true, "status": "valid", "certificate_number": "RB-2026-000123",
  "recipient_name": "…", "program_name": "…", "issuer": "Robokart Innovation Academy", "issue_date": "2026-10-20" }
```
The UI renders **only** these fields, and shows "valid" only when the backend says `valid: true`. A revoked/superseded status never renders as valid. Behaviour for an unknown code (404 vs 200 with `valid:false`) is **UNSPECIFIED** and requested.

## 5. Requests to the backend team (not assumptions)

These are gaps between what the brief requires the UI to do and what the endpoint map provides. Tagged **[REQUEST]**; the frontend will not build against any of them until they are accepted and documented.

| # | Request | Why |
|---|---|---|
| R1 | A way to **price a cart** before order creation (e.g. a quote endpoint returning line prices, availability, delivery charge, total) | Brief: "display the backend's returned price breakdown" and never trust client totals; the cart page needs this |
| R2 | Fetch several products by ID/slug in one call (e.g. `?ids=`) | Cart stores only IDs; must display current name/price/stock |
| R3 | Order response schema: order number/id, status, payment status, line snapshots, totals, delivery info; plus an idempotency mechanism (e.g. `Idempotency-Key` header) | Confirmation page and duplicate-submit safety |
| R4 | Stable list of error `code` values, including stock/price/availability rejection codes with per-item detail | "Handle stock changes and rejected orders clearly" |
| R5 | `GET /site/settings/` to carry contact info, social URLs and an **editable list of credibility claims with an `approved` flag** | Brief: stats are editable claims; don't hard-code |
| R6 | Pages lookup by slug (e.g. `/pages/{slug}/`) | About, policies, partnerships, exhibitions |
| R7 | Event/opportunity fields: Robokart relationship (organized / managed for partner / supported / participating / external), organizer type, tags, eligibility notes, cover image, timezone, last-checked | Brief §5.7–5.8 distinctions and editorial transparency |
| R8 | Filter, search, sort and pagination parameter names for programs, products, events, opportunities, articles | Shareable filtered URLs |
| R9 | Category tree shape and product→category linkage | `/shop/category/[slug]` |
| R10 | Program fields: category, learning outcomes, format, prerequisites; fees only if confirmed publishable | Program detail requirements |
| R11 | Source for `/engineering/projects` (R&D/project showcase) — e.g. `/projects/` or a pages block | No endpoint exists in the map |
| R12 | Inquiry schema per type (required/optional fields, consent field, honeypot/captcha mechanism, rate-limit responses) | Single configurable form |
| R13 | Auth details: login payloads, CSRF bootstrap, `/auth/me/` shape incl. roles, session expiry, registration/password-reset decision | Account area |
| R14 | Verification behaviour for unknown/revoked codes, and a non-guessable code format; confirm QR URL target (`/verify/certificate/{code}` on the site origin) | Verification UX |
| R15 | OpenAPI schema URL and a seed dataset for the first slice | Types generation and early integration |
| R16 | Guest-checkout policy and delivery-charge calculation (business decision) | Checkout form and totals |
| R17 | SaaS products: a detail endpoint (or confirmation that the list is the only source) and the fields for detailed description, key features, intended users, screenshots/demo media and docs/support URL (brief §5.9) | `/software/[slug]` currently renders only name, short description, status, logo and demo URL, and finds the product in the first page of the list |
| R18 | Payload for `GET /services/` (engineering/R&D service records) | Engineering services are static content (`src/content/engineering.ts`) until the shape is known; nothing is built against `/services/` |

| R19 | Opportunity payload (brief gives none) and list filters for events/opportunities (category, country, upcoming/past). Until then the frontend loads all pages (cap 10) and filters itself | `/community/events`, `/community/opportunities` |
| R20 | Article payload and body format (plain text / Markdown / HTML) | `/community/articles`; body rendered as plain-text paragraphs |
| R21 | `POST /community/submissions/` request schema, and how the frontend learns submissions are enabled (currently the build flag `NEXT_PUBLIC_COMMUNITY_SUBMISSIONS_ENABLED`) | `/community/submit` |
| R22 | CSRF: cookie and header names, and how the token is issued before the first POST (cookie on any GET, or a dedicated endpoint). Frontend assumes Django defaults (`csrftoken` / `X-CSRFToken`) | Login, orders, inquiries, submissions. Needs same-origin deployment (D1) |
| R23 | Payloads for `/me/orders/`, `/me/orders/{id}/`, `/me/profile/`, `/me/enrollments/`, `/me/batches/`, `/me/attendance/`, and which roles may call each | `/account/*` |

## 5a. Frontend proposals built in Milestone 2 (UNVERIFIED, need backend confirmation)

The brief defines inquiry TYPES but no schema (R12). To build the form, the frontend proposed the request below. It is **not** a claim about the backend. The backend should confirm or replace it, after which the types in `src/lib/api/types/inquiries.ts` and the field config in `src/lib/inquiries/config.ts` are updated.

`POST /inquiries/`
```json
{
  "inquiry_type": "course_interest | institutional_partnership | exhibition | event_management | project_development | hardware_software_solution | general",
  "name": "string (required)",
  "email": "string (required)",
  "phone": "string (optional)",
  "organization": "string (optional / required for partnership, exhibition, event_management)",
  "message": "string (optional / required for several types)",
  "details": { "project_context": "...", "desired_outcome": "...", "timeline": "...", "program": "...", "program_slug": "..." },
  "consent": true,
  "source": "/academy/exhibitions"
}
```
- `details` keys per type are listed in `src/lib/inquiries/config.ts`.
- Frontend treats validation errors as `{ errors: { "<field>": [...], "details.<field>": [...] } }`. The nested-key convention for `details` is an assumption.
- Response body is treated as opaque. Any 2xx = sent.
- The form includes a hidden honeypot input (`company_website`) that is **never sent** (bots that fill it are dropped client-side). The real spam control (throttling / captcha) is the backend's call (R12).
- Frontend only claims "sent" on a 2xx response. Network and 5xx failures keep the visitor's answers and say the enquiry was not sent. Writes are never auto-retried.

Pages built in M2 consume `GET /programs/` and `GET /programs/{slug}/` using the `[EXAMPLE]` shape only. The program audience filter runs client-side on the first page of results until filter/pagination parameters are defined (R8).

## 5b. Frontend proposals built in Milestone 4 (UNVERIFIED, need backend confirmation)

- `GET /products/?search=&category=&ordering=name|price|-price&page=` (param names proposed, R8).
- Category and product shapes as in `src/lib/api/types/products.ts` (R9).
- `POST /orders/` body: `items[{product_id, quantity}]`, `customer{name,email,phone}`, `delivery_address{address_line,city,district,province,notes}`, `payment_method`. Field errors may be nested (`customer.email`); the client flattens them to dotted keys.
- Workarounds until R1/R2: no cart pricing endpoint (client shows an estimate only) and no multi-product fetch (one `GET /products/{slug}/` per cart line).

## 5c. Frontend proposals built in Milestone 5 (UNVERIFIED, need backend confirmation)

- `Opportunity` and `Article` shapes in `src/lib/api/types/opportunities.ts` and `articles.ts` (R19, R20). `CommunityEvent` is the brief's example (§15).
- Submission body (R21): `kind`, `title`, `summary`, `description?`, `category?`, `organizer`, `country`, `location_type`, `location?`, `starts_at?`, `ends_at?`, `deadline?` (dates as YYYY-MM-DD), `official_url`, `eligibility?`, `submitter_name`, `submitter_email`, `consent`. Submissions must be PENDING by default (brief §9); the UI says so and shows nothing publicly.
- List paging uses `?page=N` (R8 assumption) and follows the `next` flag.

## 5d. Frontend proposals built in Milestone 6 (UNVERIFIED, need backend confirmation)

- Login: `POST /auth/login/` body `{email, password}`; session in an HTTP-only cookie. After login the frontend re-reads `GET /auth/me/` rather than trusting the login response. `AuthUser` = `{id, email, display_name, roles: string[]}` (R13). A 401 from `/auth/me/` means signed out; any other failure means "could not check".
- Logout: `POST /auth/logout/`; the UI signs out locally even if the call fails.
- CSRF: header added to every unsafe browser request from the cookie (R22).
- Account payload types are in `src/lib/api/types/account.ts` (R23). Order lines carry the price snapshot taken at order time. No guardian, contact or internal fields are requested or shown.
- Not built (no confirmed product need): registration, password reset, email verification. The login page says accounts are set up by Robokart.

## 6. Change log

| Date | Change | By |
|---|---|---|
| 2026-11-02 | Initial draft from shared brief | Frontend |
| 2026-11-03 | Added §5a: proposed inquiry request shape (UNVERIFIED) | Frontend |
| 2026-11-03 | M3: added R17 (SaaS detail/fields), R18 (services payload) | Frontend |
| 2026-11-03 | M4: added §5b (shop and order proposals, UNVERIFIED) | Frontend |
| 2026-11-04 | M5: added R19-R21 and §5c (opportunities, articles, submissions; UNVERIFIED) | Frontend |
| 2026-11-04 | M6: added R22 (CSRF), R23 (account payloads) and §5d (auth and account proposals, UNVERIFIED) | Frontend |
