# Robokart API Contract — v1 (DRAFT 0.1)

Status: **Draft for review; nothing implemented yet.** Paths follow the shared brief exactly. Field lists are the *intended* shapes; the generated OpenAPI schema (`/api/schema/`) becomes authoritative once an endpoint ships, and this file is updated in the same change. Items marked 🔶 depend on an open business decision (`OPEN_DECISIONS.md`) and **must not be built against until confirmed**.

Contract version header: every response includes `X-API-Version: 1`. Breaking changes are listed in the changelog at the bottom *before* they ship.

---

## 1. Conventions

- Base: `http://localhost:8000/api/v1/` (local). JSON, UTF-8. `Content-Type: application/json` for writes (multipart only for explicit upload endpoints).
- Timestamps: ISO 8601 with offset (`2027-01-15T09:00:00+05:45`). Dates: `YYYY-MM-DD`. Server stores UTC; display timezone default `Asia/Kathmandu`.
- Money: **decimal strings** with 2 places plus `currency: "NPR"`. Never numbers.
- IDs: **strings** in every payload. Public resources use `slug` for URLs. Orders use a UUID in paths and a human `order_number` for display. (The brief's `prod_123` was illustrative; real IDs are opaque strings, e.g. `"42"`; treat them as opaque.)
- Pagination (all list endpoints, page-number style, default 20, `?page_size=` max 100):
  ```json
  { "count": 42, "next": "https://…/products/?page=2", "previous": null, "results": [] }
  ```
- Ordering: `?ordering=field` or `-field` from a per-endpoint allowlist. Search: `?search=`.
- Errors (every non-2xx):
  ```json
  { "detail": "Please correct the highlighted fields.", "code": "validation_error",
    "errors": { "email": ["Enter a valid email address."] } }
  ```
  `errors` is present only for field/non-field validation (`non_field_errors` key for object-level).
- Unknown/forbidden objects the caller may not see return **404** (not 403) to avoid leaking existence.

### Error codes

| HTTP | `code` | Meaning |
|---|---|---|
| 400 | `validation_error` | field errors in `errors` |
| 400 | `insufficient_stock` | `errors.items[]` lists `{product_id, requested, available}` |
| 400 | `invalid_transition` | illegal status change |
| 401 | `not_authenticated` | login required |
| 403 | `permission_denied` / `csrf_failed` | role missing / CSRF token missing or bad |
| 404 | `not_found` | |
| 409 | `conflict` | e.g. duplicate idempotency key with different payload |
| 429 | `throttled` | `Retry-After` header set |
| 500 | `server_error` | no internals leaked |

## 2. Authentication (session cookie + CSRF) — see plan §4

1. App start: `GET /auth/csrf/` → `200 {"csrf_token": "…"}` and sets `csrftoken` cookie.
2. Unsafe requests (`POST/PUT/PATCH/DELETE`) send header `X-CSRFToken: <token>` and `credentials: "include"`.
3. `POST /auth/login/` body `{"email","password"}` → `200` current user object + sets `sessionid` (HttpOnly). Throttled. Wrong credentials → `400 invalid_credentials` (same message for unknown email).
4. `POST /auth/logout/` → `204`.
5. `GET /auth/me/` → current user or `401`.

Current user object:
```json
{ "id": "17", "email": "a@example.test", "name": "Display Name",
  "roles": ["student"], "permissions": ["academy.view_own"], "email_verified": true }
```
`roles` is for UI hints only; the backend enforces everything.

Also: `POST /auth/password-reset/` `{email}` → always `204` (no account enumeration); `POST /auth/password-reset/confirm/` `{uid,token,new_password}`; `POST /auth/register/` 🔶 (#1, #4).
CORS: only origins in `CORS_ALLOWED_ORIGINS`, credentials allowed. If deployment ends up cross-site, this section is replaced (documented in plan §4) and announced as a breaking change.

## 3. Public content

| Method & path | Auth | Notes |
|---|---|---|
| `GET /health/` | none | `{"status":"ok"}` |
| `GET /site/settings/` | none | singleton: `name, tagline, phone, email, address, social{instagram,facebook}, stats[{id,label,value,source_note}]` (only **approved/verified** stats), policy page slugs. No private data |
| `GET /pages/` , `GET /pages/{slug}/` | none | published only. `{slug,title,body,updated_at}` |
| `GET /programs/` | none | filters: `category, audience, delivery_mode, search`; ordering `title, -created`. Published only |
| `GET /programs/{slug}/` | none | see Program schema |
| `GET /services/` | none | `{slug,title,summary,description,category,inquiry_type}`; `category` ∈ academic_projects, institutional_projects, custom_hardware, software, iot_automation, pcb, research_prototype, consultation, exhibition, event_management |
| `GET /saas-products/` | none | `{slug,name,logo,short_description,description,features[],intended_users,status,demo_url,docs_url,screenshots[]}`; `status` ∈ live, beta, coming_soon, discontinued. Only items flagged public |
| `GET /articles/`, `GET /articles/{slug}/` | none | published only; filters `category, search` |

**Program** (matches brief example, plus):
```json
{ "id":"1","title":"…","slug":"…","summary":"…","description":"…",
  "category":{"slug":"robotics","name":"Robotics & Engineering"},
  "audience":["Grade 8-10"],"duration":"3 months",
  "delivery_modes":["in_person"],"status":"published",
  "cover_image":{"url":"…","alt":"…"},"enrollment_cta":"inquiry",
  "learning_outcomes":["…"] }
```
`price`/`fee` is **absent** unless an admin supplies one; the frontend must treat missing as "Enquire". `enrollment_cta` ∈ `inquiry | enroll` (🔶 #4; default `inquiry`).

## 4. Shop

> **Section 15 (Milestone 4) is authoritative for everything below where they differ.** Notably: checkout is login-required; payment methods are `qr_payment` / `bank_transfer`; no `cash_on_delivery`.

| Method & path | Auth | Notes |
|---|---|---|
| `GET /categories/` | none | tree: `{id,name,slug,parent,children[]}` |
| `GET /products/` | none | filters: `category` (slug, includes descendants), `search`, `in_stock`, `min_price`, `max_price`; ordering `price, -price, name, -created`. Active+published only |
| `GET /products/{slug}/` | none | |
| `POST /orders/` | **registered customer (login required)** — decided 2026-11-03 | throttled; header `Idempotency-Key` (required, UUID). Guests cannot order |
| `GET /me/orders/` | customer | own only |
| `GET /me/orders/{id}/` | customer | own only, else 404 |

**Product** (brief example plus variants; money fields are strings):
```json
{ "id":"12","name":"ESP32 Development Board","slug":"esp32-development-board",
  "sku":"RB-ESP32-001","short_description":"…","description":"…",
  "price":"650.00","currency":"NPR","stock_status":"in_stock","available_quantity":12,
  "category":{"slug":"…","name":"…"},
  "images":[{"url":"…","alt":"…"}],
  "specifications":[{"name":"Wireless","value":"Wi-Fi and Bluetooth"}],
  "variants":[{"id":"31","sku":"…","label":"…","price":"650.00","stock_status":"in_stock","available_quantity":12}] }
```
- Top-level `sku/price/available_quantity` = default variant. `variants` lists all when >1 (always present; may be single).
- `stock_status` ∈ `in_stock | low_stock | out_of_stock`. `available_quantity` is capped (`min(real, 20)`) **[DECISION]** so competitors can't read exact inventory; it is only informational. The checkout check is authoritative.

**Create order — request** (no prices/totals accepted; any such field → `400 validation_error`):
```json
{ "items":[{"product_id":"12","variant_id":"31","quantity":2}],
  "customer":{"name":"…","email":"…","phone":"98XXXXXXXX"},
  "delivery_address":{"address_line":"…","city":"…","district":"…","province":"…","notes":""},
  "payment_method":"bank_transfer",
  "coupon_code":"" }
```
`variant_id` optional (default variant). `payment_method` ∈ `qr_payment | bank_transfer` (**revised 2026-11-03**: no merchant accounts yet, so payment is a manual QR/screenshot flow; eSewa/Khalti/ConnectIPS/Fonepay gateways come later behind the same field; **no cash on delivery**). Unsupported values → `400 payment_method_unavailable`.

**Order — response `201`** (also shape of `/me/orders/{id}/`):
```json
{ "id":"6f1c…uuid","order_number":"RK-2026-000123",
  "status":"pending","payment_status":"unpaid","payment_method":"bank_transfer",
  "items":[{"product_name":"…","sku":"…","variant_label":"","unit_price":"650.00","quantity":2,"line_total":"1300.00"}],
  "subtotal":"1300.00","discount_total":"0.00","shipping_total":"0.00","grand_total":"1300.00","currency":"NPR",
  "customer":{…},"delivery_address":{…},
  "shipment":{"status":"not_shipped","carrier":"","tracking_note":"","shipped_at":null},
  "payment_instructions":"…",     // text from admin for bank transfer, else ""
  "created_at":"…" }
```
- Replay with the same `Idempotency-Key` and same body → `200` with the original order. Same key + different body → `409 conflict`.
- **Payment flow (planned, Milestone 4):**
  1. Checkout creates the order (`status: pending`, `payment_status: unpaid`).
  2. The customer clicks **Pay now** → `GET /me/orders/{id}/payment-instructions/` (owner only, only while `payment_status` is `unpaid`) returns `{order_number, amount, currency, method, qr_image_url|null, is_placeholder, instructions}`. Until a real QR image is uploaded by an admin, `qr_image_url` is `null` and `is_placeholder` is `true`: the frontend shows its own placeholder image **only at this step**, never earlier.
  3. The customer pays outside the site and uploads a screenshot: `POST /me/orders/{id}/payment-proof/` (multipart, one image, jpg/png/webp, ≤5 MB) → `payment_status: pending_verification`.
  4. Staff compare the screenshot with the actual bank/wallet statement and mark the payment `paid` or `failed` in Admin. **A screenshot is never treated as proof by the system**; there is no automatic confirmation.
- Out of stock → `400 insufficient_stock`; nothing is reserved or created.
- Status values: `pending, confirmed, processing, shipped, delivered, cancelled, returned`. Payment: `unpaid, pending_verification, paid, failed, refunded, cancelled`. They are independent fields.
- The client displays backend totals only; it must never compute or send a trusted total.
- `shipping_total` is `0.00` with a `shipping_note` until delivery rules are confirmed 🔶 #3.

## 5. Academy self-service (authenticated)

| Method & path | Role | Returns |
|---|---|---|
| `GET /me/profile/` | student | own profile: name, email, phone, school/institution, grade/level, enrollment summary. **Guardian details are not returned** to the student endpoint unless 🔶 #5 says so |
| `PATCH /me/profile/` | student | limited editable fields (phone, institution, display preferences) |
| `GET /me/enrollments/` | student | `[{id,program{slug,title},status,batch{id,name}|null,enrolled_at,completed_at}]` |
| `GET /me/batches/` | student | `[{id,name,program,start_date,end_date,schedule,instructors[{name}]}]` |
| `GET /me/attendance/` | student | `?batch=` `[{date,batch_id,status}]` and a summary `{present,absent,late,excused}` |
| `GET /me/certificates/` | student | own certificates incl. `verification_url`, `qr_code_url` (added endpoint) |

## 6. Verification (public, throttled `verify_public`)

`GET /verify/certificates/{verification_code}/`
```json
{ "valid": true, "status": "valid",
  "certificate_number": "RB-2026-000123",
  "recipient_name": "Student display name",
  "program_name": "Program name",
  "issuer": "Robokart Innovation Academy",
  "issue_date": "2026-10-20",
  "completion_date": null, "duration": null, "grade": null,
  "checked_at": "2026-11-02T10:00:00+05:45" }
```
- Revoked → `200 {"valid": false, "status": "revoked", "certificate_number": "…", "issuer": "…", "checked_at": "…"}` (**no** recipient or program, **no** reason).
- Superseded → `200 {"valid": false, "status": "superseded", "certificate_number":"…","issuer":"…","checked_at":"…"}`.
- Unknown code → `404 {"detail":"Certificate not found.","code":"not_found"}`; `valid` is never `true` unless status is `valid`.
- The key set is fixed and test-enforced. Never returned: DOB, phone, address, guardian data, notes, account info, issuing staff identity, revocation reason.
- QR payload = the frontend verification page URL containing the code: `{FRONTEND_BASE_URL}/verify/certificate?code=<verification_code>`. `FRONTEND_BASE_URL` is an env var.

`GET /verify/employees/{verification_code}/` (lookup by non-guessable code only; staff ID lookup is not offered because it's enumerable — plan §6)
```json
{ "valid": true, "verified": true,
  "name": "…", "designation": "…", "organization": "Robokart Innovation Academy",
  "status": "active", "photo_url": null, "checked_at": "…" }
```
- `status` ∈ `active | inactive | former` (🔶 #7 may remove `designation` or `photo_url`). Inactive/former → `valid:false` with the same minimal set.
- Unknown code or a profile with public verification disabled → `404 not_found`.
- Never returned: staff ID, email, phone, address, salary, ID documents, notes, dates of birth.

## 7. Events, opportunities, community

| Method & path | Auth | Notes |
|---|---|---|
| `GET /events/` | none | published/registration_open/full/completed (cancelled shown as cancelled); filters: `category, relationship, scope=national|international, country, location_type, status, upcoming=true, search`; ordering `starts_at, -starts_at`; `featured=true` |
| `GET /events/{slug}/` | none | |
| `GET /opportunities/`, `GET /opportunities/{slug}/` | none | filters `type` (scholarship, internship, fellowship, competition_entry, other), `country`, `open=true`; ordering `deadline` |
| `POST /community/submissions/` | none or session 🔶 (#9) | always created `pending`; response `201 {"id","status":"pending","message":"…reviewed before publication"}` |

**Event** (brief shape plus):
```json
{ "id":"…","title":"…","slug":"…","summary":"…","description":"…",
  "category":"competition","tags":["robotics"],
  "organizer":"Organizer name","organizer_type":"external",
  "robokart_relationship":"external_listing",
  "location_type":"physical","country":"Nepal","location":"Venue, City",
  "starts_at":"…","ends_at":"…","timezone":"Asia/Kathmandu",
  "registration_deadline":"…","official_url":"https://…",
  "status":"published","featured":false,"cover_image":{"url":"…","alt":"…"},
  "eligibility":"…","source_checked_at":"2026-11-01T12:00:00+05:45" }
```
`robokart_relationship` ∈ `organized | managed_for_partner | supported | participating | external_listing`. The frontend **must** use it to label Robokart's role (never imply organizer when not).
Submission request: `{ "type":"event|opportunity|announcement", "title","summary","organizer","official_url","country","location","location_type","starts_at","ends_at","registration_deadline","eligibility","submitter_name","submitter_email","consent_given":true, "website":"" }` (`website` is a honeypot; must be empty). Public contact for corrections is in `/site/settings/` (`report_contact_email`).

## 8. Inquiries

`POST /inquiries/` (throttled `inquiry_create`, honeypot `website`, consent required) → `201 {"id","status":"new","message":"…"}`.
```json
{ "type":"project_development",
  "name":"…","email":"…","phone":"…","organization":"…",
  "message":"…","consent_given":true,"source_page":"/engineering/projects",
  "details":{ "project_context":"…","desired_outcome":"…","timeline":"…" },
  "website":"" }
```
`type` ∈ `course_interest, institutional_partnership, exhibition, event_management, project_development, hardware_software, general`. Required `details` keys per type are in the OpenAPI schema (e.g. `course_interest` needs `program_slug`; `exhibition` needs `institution_name, student_count_estimate`). The form must not ask for confidential documents (no file field). Responses never echo submitted data back.

## 9. Admin API (`/admin/…`) — all require authentication + role; paginated + `search`/filter; every write audited

| Resource | Path | Roles |
|---|---|---|
| Inquiries | `GET /admin/inquiries/`, `GET/PATCH /admin/inquiries/{id}/` (status, assignee, internal_note) | admin, academy_manager (course/partnership types), event_manager (event types), super_admin |
| Programs & categories | `/admin/programs/`, `/admin/program-categories/` CRUD | academy_manager, admin |
| Batches | `/admin/batches/` CRUD; `POST /admin/batches/{id}/instructors/` | academy_manager, admin; instructor: read own |
| Students | `/admin/students/` (list/detail/create/update) | academy_manager, admin; guardians at flat `/admin/guardians/?student=<id>` (same roles); instructors see roster via `/admin/batches/{id}/roster/` with minimal fields only |
| Enrollments | `/admin/enrollments/` CRUD; `POST …/{id}/complete/` | academy_manager, admin |
| Attendance | `GET/POST /admin/batches/{id}/sessions/`, `PUT /admin/sessions/{id}/records/` | academy_manager; instructor for assigned batches only |
| Assessments | `/admin/assessments/` | academy_manager; instructor (assigned batches) |
| Certificates | `GET /admin/certificates/`, `POST /admin/certificates/` `{enrollment_id}` issue, `POST …/{id}/revoke/` `{reason}`, `POST …/{id}/reissue/` | academy_manager, admin, super_admin (decided 2026-11-03: admin and mods may revoke; "mods" interpreted as academy_manager) |
| Staff | `/admin/staff/` CRUD, `POST …/{id}/deactivate/`, `POST …/{id}/regenerate-code/` | admin, super_admin |
| Categories / products / variants | `/admin/categories/`, `/admin/products/`, `/admin/products/{id}/variants/` | shop_manager, admin |
| Stock | `GET /admin/stock-movements/`, `POST /admin/variants/{id}/stock-adjustments/` `{delta,reason}` | shop_manager, admin |
| Orders | `GET /admin/orders/`, `GET /admin/orders/{id}/`, `POST …/{id}/transition/` `{status,note}`, `POST …/{id}/payments/` (record/confirm/refund), `PUT …/{id}/shipment/` | shop_manager, admin |
| Events / opportunities / articles | `/admin/events/`, `/admin/opportunities/`, `/admin/articles/` CRUD | event_editor, admin (event_manager: events) |
| Community moderation | `GET /admin/community/submissions/`, `POST …/{id}/approve/ reject/ edit(PATCH)/`, `POST /admin/community/entries/{id}/expire/ feature/`, `GET …/{id}/history/` | event_editor, admin |
| Services / SaaS / pages / settings | `/admin/services/`, `/admin/saas-products/`, `/admin/pages/`, `/admin/site-settings/`, `/admin/site-stats/` | admin, super_admin |
| Users & roles | `/admin/users/`, `PUT /admin/users/{id}/roles/` | super_admin only |
| Audit log | `GET /admin/audit-log/` read-only | super_admin |

Detailed request/response schemas for admin endpoints are added per milestone and appear in OpenAPI; this table is the stable path and permission list.

## 10. Permission matrix (authoritative summary)

`R`=read, `W`=write, `own`=own records only, `assigned`=assigned batches only, `—`=no access.

| Area | public | student | customer | instructor | academy_mgr | shop_mgr | event_editor | event_mgr | admin | super_admin |
|---|---|---|---|---|---|---|---|---|---|---|
| Published content/products/events | R | R | R | R | R | R | R | R | R/W | R/W |
| Own orders | — | — | own R | — | — | — | — | — | — | — |
| Orders (all) | — | — | — | — | — | R/W | — | — | R/W | R/W |
| Student records incl. guardian | — | own (no guardian) | — | — | R/W | — | — | — | R/W | R/W |
| Roster / attendance | — | own | — | assigned R/W (minimal fields) | R/W | — | — | — | R/W | R/W |
| Certificates issue/revoke | verify only | own R | — | — | R/W | — | — | — | R/W | R/W |
| Staff records | verify only | — | — | — | — | — | — | — | R/W | R/W |
| Moderation | submit | submit | submit | — | — | — | R/W | — | R/W | R/W |
| Roles/audit log | — | — | — | — | — | — | — | — | audit R? 🔶 | R/W |

## 11. Changes from the brief (so nothing is a surprise)

Added: `GET /auth/csrf/`, `GET /health/`, `POST /auth/password-reset/…`, `GET /me/certificates/`, `PATCH /me/profile/`. Clarified: IDs are opaque strings rather than `prod_123`; `Idempotency-Key` header on order creation; employee verification by code only; `/events/` serves both Robokart and community events (the frontend's `/community/events` route calls `/events/?scope=…`).

## 12. Changelog

- 0.4 (2026-11-03) — Milestone 4 (commerce) implemented, see section 15. Added `/auth/register/`, `/auth/change-password/`; password-reset endpoints now live. Order `payment_instructions` field removed from the create response (use the Pay-now endpoint). Admin payment path is `POST /admin/orders/{id}/payment/` (not `/payments/`).
- 0.3 (2026-11-03) — Milestone 3 endpoints implemented (section 14): certificates + employee verification. Payment methods revised to `qr_payment` / `bank_transfer` (no merchant accounts yet).
- 0.2 (2026-11-03) — Milestone 2 endpoints implemented (see section 13). Decisions applied: registered-only checkout; payment methods esewa/khalti/connectips/bank_transfer; no COD. Guardians are a flat resource (`/admin/guardians/`), not nested. `/me/attendance/` envelope gains `summary`. Program ordering key is `created`.
- 0.1 (2026-11-02) — initial draft, no endpoints live.

---

## 13. Milestone 2 — implemented academy endpoints (v0.2)

All paths relative to `/api/v1/`. Auth: session + CSRF (section 2). All IDs are strings. Errors use the standard shape. Lists use the standard pagination envelope unless stated.

### 13.1 Student self-service (role `student`; others get 403, anonymous 401)

| Endpoint | Behaviour |
|---|---|
| `GET /me/profile/` | `{id, full_name, email, phone, institution, level, active_enrollments}`. `404` if the login has the student role but no linked student record. **No guardian, notes or admin fields** |
| `PATCH /me/profile/` | Only `phone` and `institution` are editable; other fields are ignored |
| `GET /me/enrollments/` | `{id, program{slug,title}, status, batch{id,name}|null, enrolled_at, completed_at}` — own only |
| `GET /me/batches/` | active/completed batches: `{id, name, program{slug,title}, start_date, end_date, schedule, instructors[{name}]}` (instructor **names only**) |
| `GET /me/attendance/?batch=<id>` | `{count,next,previous,results:[{date,batch_id,status}], summary:{present,absent,late,excused}}`, newest first; summary covers the whole filtered set, not just the page |

Enrollment `status`: `inquiry, pending, active, completed, withdrawn, cancelled`. Attendance `status`: `present, absent, late, excused`.

### 13.2 Staff API

Roles: **M** = super_admin / admin / academy_manager. **I** = instructor (assigned batches only; other batches return 404).

| Endpoint | Roles | Notes |
|---|---|---|
| `/admin/program-categories/` CRUD | M | `{id,name,slug}` |
| `/admin/programs/` CRUD | M | all program fields incl. `status, fee, enrollment_cta, is_demo`; delete refused (`protected`) when batches/enrollments exist |
| `/admin/students/` CRUD | M | `{id, user_id|null, full_name, email, phone, institution, level, is_minor, is_active, admin_notes, created_at, updated_at}`; `user_id` links a login and grants the `student` role; delete refused if enrollments exist (deactivate instead) |
| `/admin/guardians/?student=<id>` CRUD | M only | `{id, student_id, name, relationship, phone, email, is_primary}`; one primary per student |
| `/admin/batches/` | M: CRUD. I: GET list/detail | `{id, program_id, name, start_date, end_date, schedule, capacity|null, status, instructors[{id,name}], enrolled_count}`. Status: `planned, open, running, completed, cancelled`. Name unique per program |
| `POST /admin/batches/{id}/instructors/` `{user_id}` | M | user must have the instructor role; `201` returns the batch |
| `DELETE /admin/batches/{id}/instructors/{user_id}/` | M | `204` |
| `GET /admin/batches/{id}/roster/` | M, I | unpaginated list of **active** enrollments: `[{enrollment_id, student_name, status}]` only |
| `GET /admin/batches/{id}/sessions/`, `POST …` `{date, topic?}` | M, I | one session per batch per date; date within batch dates; duplicate → `400 duplicate_session` |
| `GET /admin/sessions/?batch=&date=`, `GET /admin/sessions/{id}/` | M, I | |
| `GET/PUT /admin/sessions/{id}/records/` | M, I | PUT body: `[{enrollment_id, status, note?}]` (upsert). Only **active/completed members of that batch** accepted. Returns `[{enrollment_id, student_name, status, note}]` |
| `/admin/enrollments/` GET, POST, PATCH (no DELETE) | M | `{id, student_id, student_name, program_id, program_title, batch_id|null, status, enrolled_at, completed_at, completion{completed_on,grade,remarks}|null, admin_notes}`. POST `{student_id, program_id, batch_id?, status?}` (default `pending`). PATCH may change `status`, `batch_id`, `admin_notes`; `student_id`/`program_id` immutable. Filters: `student, program, batch, status` |
| `POST /admin/enrollments/{id}/complete/` `{completed_on?, grade?, remarks?}` | M | only `active` → `completed`; creates the completion record |
| `/admin/assessments/` GET, POST, PATCH, DELETE | M: all. I: GET/POST/PATCH on own batches; no DELETE | `{id, enrollment_id, title, kind, max_score, score|null, assessed_on|null, remarks}`; `0 <= score <= max_score` |

Transitions (other → `400 invalid_transition`): `inquiry→pending|cancelled`, `pending→active|withdrawn|cancelled`, `active→withdrawn`; `active→completed` only via `/complete/`. One open (pending/active) enrollment per student per program (`400 duplicate_enrollment`). Full batch → `400 batch_full`. Batch must belong to the enrollment's program.

Not yet implemented: student projects API (admin site only), certificates, employees, commerce, events/community, inquiries.

---

## 14. Milestone 3 — certificates and employee verification (v0.3)

### 14.1 Public (no login; throttled `verify_public`: 30/min per IP)

| Endpoint | Response |
|---|---|
| `GET /verify/certificates/{verification_code}/` | `200` valid: `{valid:true, status:"valid", certificate_number, recipient_name, program_name, issuer, issue_date, completion_date|null, duration|null, grade|null, checked_at}`. `grade` is `null` unless an admin enabled it for that certificate. `200` revoked/superseded: `{valid:false, status:"revoked"|"superseded", certificate_number, issuer, checked_at}` — nothing about the holder. Unknown code: `404 {detail, code:"not_found"}`. Header `Cache-Control: no-store` |
| `GET /verify/certificates/{verification_code}/qr/` | `image/png` QR encoding `{FRONTEND_BASE_URL}/verify/certificate?code=<code>`; `404` for unknown codes |
| `GET /verify/employees/{verification_code}/` | `200 {valid, verified, name, designation, organization, status:"active"|"inactive"|"former", photo_url|null, checked_at}`; `valid`/`verified` are `true` only for **active** staff. `photo_url` only for active staff whose photo was approved. Unknown code **or** profile with public verification disabled: `404 not_found` (indistinguishable) |
| `GET /verify/employees/{verification_code}/qr/` | `image/png` QR for `{FRONTEND_BASE_URL}/verify/employee?code=<code>` |

Lookup is by the random `verification_code` only. Certificate numbers and staff IDs are **not** lookup keys (sequential values would be enumerable). Frontend: treat `valid:false` as a distinct state from "not found". Never cache verification responses. The frontend verification pages are `/verify/certificate?code=` and `/verify/employee?code=`.

### 14.2 Student: `GET /me/certificates/` (role `student`, own only, paginated)

`{id, certificate_number, program_name, issue_date, status, verification_code, verification_url, qr_code_url}`. Revoked certificates are listed with `status:"revoked"` (no reason shown).

### 14.3 Staff API

| Endpoint | Roles | Notes |
|---|---|---|
| `GET /admin/certificates/`, `GET /admin/certificates/{id}/` | academy_manager, admin, super_admin | filters `status, enrollment`, search `certificate_number, recipient_name, program_name` |
| `POST /admin/certificates/` `{enrollment_id, issue_date?, show_grade?}` | same | enrollment must be `completed` with a completion record; one **valid** certificate per enrollment (`400 already_issued` / `not_completed`) |
| `POST /admin/certificates/{id}/revoke/` `{reason}` | same | reason required; only valid certificates (`400 invalid_transition`) |
| `POST /admin/certificates/{id}/reissue/` | same | valid → superseded; returns the **new** certificate (`201`) with a new number and code; the old code verifies as `superseded` |
| `GET /admin/certificates/{id}/verification-log/` | same | `{created_at, result}` rows, newest first |
| `GET/POST/PATCH /admin/staff/`, `GET /admin/staff/{id}/` | admin, super_admin | `{id, staff_id, verification_code, verification_url, full_name, designation, organization, status, photo_approved, public_verification_enabled, start_date, end_date, work_email, phone, internal_notes, created_at, updated_at}`. `staff_id` (RK-0001…) and `verification_code` are server-generated and read-only. **No DELETE** (405): set status instead |
| `POST /admin/staff/{id}/deactivate/` | admin, super_admin | status → `inactive` |
| `POST /admin/staff/{id}/regenerate-code/` | admin, super_admin | invalidates the old link/QR immediately |

Certificate data is a snapshot taken at issue time: renaming the student later does not change an issued certificate (reissue to correct it). Photos are uploaded in Django Admin (not the API).

---

## 15. Milestone 4 — shop, orders, payments, inventory (v0.4)

### 15.1 Account endpoints added

| Endpoint | Notes |
|---|---|
| `POST /auth/register/` `{email, name, phone?, password}` | public, CSRF required, throttled (5/h). Creates a **customer** (role cannot be chosen), logs in, `201` current-user object. `400` if the email exists or the password is weak |
| `POST /auth/password-reset/` `{email}` | always `204`; emails a link `{FRONTEND_BASE_URL}/reset-password?uid=…&token=…` when the account exists |
| `POST /auth/password-reset/confirm/` `{uid, token, new_password}` | `204`; bad/used/expired → `400 invalid_token` |
| `POST /auth/change-password/` `{old_password, new_password}` | login required; `204`; session stays signed in |

Email verification is **not** implemented yet (`email_verified` stays false).

### 15.2 Public catalogue

`GET /categories/` — `[{id,name,slug,description,children:[…]}]` (active only, not paginated).
`GET /products/`, `GET /products/{slug}/` — shape in section 4. Filters: `category=<slug>` (includes subcategories), `in_stock=true|false`, `min_price`, `max_price` (compare against the lowest active variant price), `search`; `ordering=price|-price|name|-name|created|-created`. `available_quantity` is capped at 20 and `stock_status` is `in_stock | low_stock | out_of_stock` (out-of-stock products stay listed). `price` is a decimal string. Draft/archived products, products without an active variant, and products in inactive categories never appear.
`GET /payment-methods/` — `[{code:"qr_payment",label},{code:"bank_transfer",label}]`.

### 15.3 Orders (login required; any signed-in user)

`POST /orders/` — header `Idempotency-Key` (1-64 chars, **required**), body:
```json
{ "items":[{"product_id":12,"variant_id":31,"quantity":2}],
  "customer":{"name":"…","email":"…","phone":"98XXXXXXXX"},
  "delivery_address":{"address_line":"…","city":"…","district":"…","province":"","notes":""},
  "payment_method":"qr_payment", "coupon_code":"" }
```
`product_id`/`variant_id` are integers here (as returned in product payloads, which render them as strings: convert with `Number()`); `variant_id` optional (default variant). Max 20 lines, quantity 1-10 per line; duplicate lines are merged. **Any of `price, unit_price, total, subtotal, grand_total, discount, discount_total, shipping_total, line_total, status, payment_status, currency` in the body → `400` listing the offending keys.** Responses: `201` created; `200` replay of the same key + same body (returns the original, stock deducted once); `409 conflict` same key with a different body.
Errors: `400 insufficient_stock` with `errors.items:[{product_id, variant_id, sku, requested, available}]` (numbers; nothing reserved or created), `400 item_unavailable`, `400 invalid_coupon`, `400 payment_method_unavailable`, `400 validation_error`.
Response: section 4 order shape (`items[].unit_price`/`line_total` are price snapshots; `shipping_note` explains a 0.00 shipping fee). Totals: `grand_total = subtotal − discount_total + shipping_total`; shipping is a single configurable flat fee until delivery pricing is decided (OPEN_DECISIONS #3). Coupons: percent or fixed, optional minimum/validity/usage cap, **one use per customer**.

`GET /me/orders/`, `GET /me/orders/{id}/` — own orders only (UUID ids; others → 404). `POST /me/orders/{id}/cancel/` — allowed while not paid; releases stock; paid orders → `400 cancel_not_allowed` (contact the shop).

### 15.4 Pay now → screenshot flow

1. `GET /me/orders/{id}/payment-instructions/` — owner only, only while `status=pending` and `payment_status` is `unpaid|failed` (else `400 payment_not_required`):
   `{order_number, method, amount, currency, reference, qr_image_url|null, is_placeholder, instructions, bank_details}`. For `qr_payment`: `qr_image_url` is the admin-uploaded QR, or `null` with `is_placeholder:true` — **the frontend shows its own placeholder image only in this step**. For `bank_transfer`: `bank_details` text, no QR. Quote `reference` (the order number) in the payment remark.
2. `POST /me/orders/{id}/payment-proof/` — `multipart/form-data`, field `image` (jpg/png/webp, ≤5 MB, validated as a real image). Sets `payment_status:"pending_verification"`. Throttled (20/h). The file is stored **privately** (no public URL).
3. Staff verify and set `paid` / `failed`. Marking **paid** auto-confirms a pending order. Nothing a browser does (redirect, upload, status call) can mark an order paid.
Order `status`: `pending → confirmed → processing → shipped → delivered`, plus `cancelled`, `returned`. An order cannot move past `pending` until `payment_status` is `paid` (`400 payment_required`). `payment_status`: `unpaid, pending_verification, paid, failed, refunded, cancelled`. Unpaid pending orders are cancelled automatically after `UNPAID_ORDER_TIMEOUT_HOURS` (default 48) by `manage.py cancel_unpaid_orders` (cron).

### 15.5 Staff API (roles: shop_manager, admin, super_admin; everyone else 403)

| Endpoint | Notes |
|---|---|
| `/admin/categories/` CRUD | delete refused while it has children/products |
| `/admin/products/` GET, POST, PATCH | **no DELETE** (archive via `status`). POST requires `variants:[{sku, label?, price, initial_stock?, low_stock_threshold?, is_default?}]` (≥1, unique SKUs); first variant is the default; initial stock is written to the ledger as a `receipt` |
| `GET/POST /admin/products/{id}/variants/` | add a variant (optionally with `initial_stock`) |
| `/admin/variants/` GET, PATCH | `stock_on_hand` is **read-only**; price changes are audited |
| `POST /admin/variants/{id}/stock-adjustments/` `{delta, reason}` | reason required; delta ≠ 0; cannot go below zero (`400 insufficient_stock`) |
| `GET /admin/stock-movements/?variant=&kind=&search=` | append-only ledger: `{id, variant_id, sku, kind, delta, balance_after, reason, order_number, created_by_name, created_at}`; kinds `receipt, sale, adjustment, return, cancel_release` |
| `/admin/coupons/` GET, POST, PATCH | no delete (deactivate); percent ≤ 100; codes stored uppercase |
| `GET /admin/orders/`, `GET /admin/orders/{id}/` | filters `status, payment_status, payment_method, created_after, created_before`; search order number / customer name / email / phone |
| `POST /admin/orders/{id}/transition/` `{status, note?}` | enforces the transition table; `cancelled` releases stock |
| `POST /admin/orders/{id}/payment/` `{status: paid|failed|refunded, reference?, note?}` | only valid payment transitions (`unpaid/pending_verification/failed → paid|failed`, `paid → refunded`) |
| `PUT /admin/orders/{id}/shipment/` `{carrier?, tracking_note?}` | shipped/delivered timestamps are set by status transitions |
| `GET /admin/orders/{id}/payment-proof/` | streams the private screenshot (`Cache-Control: private, no-store`); each view is audited |

Refunds are **recorded**, not executed: money is returned manually, then the payment is marked `refunded`. Returned goods are not restocked automatically; use a stock adjustment after inspection. Product images and the payment QR are uploaded in Django Admin (not the API).
