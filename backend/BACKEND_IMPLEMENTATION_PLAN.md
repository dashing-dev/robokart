# Robokart Backend — Implementation Plan (Milestone 0)

Status: **proposal for review**. Nothing is implemented yet. Version 0.1, 2026-11-02.

Source of truth: `Robokart_Platform_Claude_Build_Brief.md` (Parts A, B, C, E, F). Where this plan departs from the brief or fills a gap, it is marked **[DECISION]** (technical, made by backend) or **[ASK]** (business/security/cost/integration, needs Robokart confirmation; tracked in `OPEN_DECISIONS.md`).

---

## 1. Repository assessment

- The repository is **empty**. No existing Django project, dependencies, migrations or conventions to preserve. The project will be initialised cleanly under `backend/`.
- The brief's repo layout is `robokart-platform/{frontend,backend,integration}`. This backend lives in `backend/`; `integration/` holds copies of `API_CONTRACT.md` and `ENVIRONMENT.md`. Because the two Claude accounts cannot share a live repo, **the copy under `backend/` is canonical** and the user relays it to the frontend account.
- Sandbox note: the working environment has Python 3.12 and **no network access**, so I cannot `pip install` or run PostgreSQL here. Milestone 1 code will be written carefully but test results can only be claimed if they were actually run. I will state clearly at each milestone what was and was not executed. If you run the code locally, send me the failures and I will fix them.

## 2. Technology and versions

| Concern | Choice | Notes |
|---|---|---|
| Language | Python 3.12 | matches the available runtime |
| Framework | Django (current LTS line, 5.2.x) + DRF | LTS chosen for stability; exact pins are written to `requirements.txt` in Milestone 1 after resolving real versions |
| DB | PostgreSQL via `psycopg` 3 | needed for row locking, partial unique indexes, check constraints |
| OpenAPI | `drf-spectacular` | schema at `/api/schema/`, Swagger UI at `/api/docs/` (DEBUG or staff only in prod) |
| Filtering | `django-filter` | |
| CORS | `django-cors-headers` | explicit origins, never `*` with credentials |
| Config | `django-environ` | `.env` only; `.env.example` has placeholders |
| Images | Pillow | upload validation |
| QR codes | `qrcode` (pure Python, free) | PNG generated on demand |
| Tests | `pytest` + `pytest-django` | repeatable command: `pytest` |
| Serving | `gunicorn` (+ `whitenoise` for static) | VPS-friendly, no provider assumption |

All are free/open source. **No Redis, Celery, S3 or paid service in the base plan** (see §9 for throttling cache and email).

## 3. Django app structure

```
backend/
  config/                 settings (base/dev/prod), urls, wsgi/asgi
  apps/
    accounts/             User, Role, UserRole, auth endpoints, permission classes
    content/              SiteSettings, SiteStat, Page, Article, MediaAsset
    academy/              Program, ProgramCategory, Batch, StudentProfile, GuardianContact,
                          Enrollment, BatchMembership, AttendanceRecord, Assessment/Completion, StudentProject
    certificates/         Certificate, CertificateVerificationLog, issuing/revocation services
    employees/            StaffProfile, public verification
    commerce/             Category, Product, ProductVariant, ProductImage, ProductSpec, StockMovement,
                          Order, OrderItem, PaymentRecord, Shipment, ShippingRate, Coupon(optional)
    events/               Event (Robokart-organised, managed, supported, participating, external)
    community/            Opportunity, CommunitySubmission, ModerationLog
    inquiries/            Inquiry (one reusable model, typed)
    services/             Service, SaaSProduct
    audit/                AuditLog + helper used by services/admin
  tests/                  cross-app tests (permissions, concurrency, public-data minimisation)
  manage.py  requirements.txt  .env.example  README.md
  API_CONTRACT.md  BACKEND_IMPLEMENTATION_PLAN.md  INTEGRATION_NOTES.md  OPEN_DECISIONS.md
```

Conventions inside each app: `models.py`, `services.py` (multi-step business operations, always inside `transaction.atomic`), `serializers.py` (split `Public*`, `Me*`, `Admin*`), `views.py`, `permissions.py`, `admin.py`, `tests/`.

**[DECISION]** Public/private separation is enforced by **separate serializer classes per audience**. Public serializers use an explicit field allowlist (never `fields="__all__"` or `exclude`).

## 4. Authentication strategy

**[DECISION] Primary: Django session auth with HttpOnly cookies + CSRF**, as the brief recommends, provided frontend and API are **same-site** (e.g. `www.example.np` and `api.example.np`, or one origin with `/api` proxied).

- Login: `POST /api/v1/auth/login/` → sets `sessionid` (HttpOnly, Secure in prod, `SameSite=Lax`).
- CSRF: `GET /api/v1/auth/csrf/` sets/returns the CSRF token; frontend sends `X-CSRFToken` on unsafe methods. `CSRF_TRUSTED_ORIGINS` and `CORS_ALLOWED_ORIGINS` set explicitly from env; `CORS_ALLOW_CREDENTIALS=True`.
- Logout invalidates the server-side session (real revocation, unlike JWT).
- No tokens in `localStorage`. Frontend uses `credentials: "include"`.
- Session lifetime 2 weeks sliding by default; configurable. Staff roles: shorter (8h) **[DECISION]**.
- Passwords: Django's PBKDF2 default (or Argon2 if a library is approved), `AUTH_PASSWORD_VALIDATORS` enabled, login throttled per IP and per account identifier.
- Password reset: tokens via Django's token generator; email is sent through Django's email backend. Dev uses the console backend. **[ASK]** which SMTP/email provider (cost) before launch.
- Registration: customers/students can self-register only if the product flow needs it **[ASK #1, #4]**. Staff accounts are created by admins only. Email verification before a customer account can view order history is designed but optional.

**Fallback if the frontend ends up on a different registrable domain** (e.g. `vercel.app` + a separate API domain): third-party-cookie restrictions break `SameSite=Lax` sessions. In that case switch to short-lived JWT access token + rotating refresh token in an HttpOnly cookie, with a server-side denylist. This is a larger change, so **[ASK #11]** hosting/domain structure early.

## 5. Roles and permissions

**[DECISION]** Multi-role via tables, not a single string:

- `Role` (fixed set of codes: `super_admin, admin, academy_manager, instructor, shop_manager, event_editor, event_manager, staff, student, customer`) and `UserRole(user, role, granted_by, granted_at)`.
- Roles also map to Django `Group`s with model permissions so **Django Admin and the API share one permission source**. A data migration creates the groups and their permission sets; `UserRole` assignment syncs the user's groups. (Avoids Admin and API drifting apart.)
- `is_superuser` ⇔ `super_admin`.
- `public` is "unauthenticated", not a stored role.

DRF permission classes (in `accounts/permissions.py`): `HasRole("shop_manager")`, `IsOwner`, `IsAssignedInstructor`, `ReadOnlyOrHasRole`, etc. Object-level checks are in `has_object_permission` and **querysets are filtered by actor**, so unrelated objects return 404 (no existence leak).

Scope matrix (summary; full table in `API_CONTRACT.md`):

| Role | Can |
|---|---|
| super_admin | everything, incl. role assignment and audit log |
| admin | operational admin except role assignment/superuser changes |
| academy_manager | programs, batches, enrollment, attendance, assessments, certificates (issue **and** revoke subject to [ASK #6]) |
| instructor | only batches where assigned: roster (minimal fields), attendance, assessments for those students; no guardian data, no DOB, no address |
| shop_manager | categories, products, variants, stock, orders, payments, shipments; no student/staff data |
| event_editor | events, opportunities, articles, moderation queue |
| event_manager | event operations records, event-management inquiries |
| staff | own StaffProfile (limited) |
| student | own profile/enrollments/batches/attendance/certificates |
| customer | own orders/addresses |

Sensitive fields (guardian contacts, DOB, home address, admin notes, staff salary/ID documents) are only visible to explicit roles and are **never** in public or instructor serializers. Staff salary/ID documents: **[DECISION]** not stored at all in the first version (not needed for verification; data minimisation). Revisit if HR use is requested.

## 6. Data model outline (ER summary)

```
User 1─* UserRole *─1 Role
User 1─0..1 StudentProfile 1─* GuardianContact           (restricted)
User 1─0..1 StaffProfile                                  (public verification subset)
ProgramCategory 1─* Program
Program 1─* Batch *─* User (instructors, via BatchInstructor)
StudentProfile 1─* Enrollment *─1 Program
Enrollment 0..1─* BatchMembership *─1 Batch               (an enrollment is placed in a batch)
Batch 1─* Session? ─* AttendanceRecord *─1 StudentProfile (see note)
Enrollment 1─0..1 CompletionRecord; Enrollment 1─* Assessment
StudentProfile 1─* StudentProject
CompletionRecord/Enrollment 1─* Certificate (supersede chain via superseded_by)
Certificate 1─* CertificateVerificationLog
Category(tree) 1─* Product 1─* ProductVariant 1─* StockMovement
Product 1─* ProductImage, 1─* ProductSpec
Order *─1 User(null for guest) 1─* OrderItem *─1 ProductVariant(snapshot fields)
Order 1─* PaymentRecord, 1─* Shipment
Event, Opportunity, CommunitySubmission 1─* ModerationLog
Inquiry (typed), Service, SaaSProduct, Article, Page, SiteSettings, SiteStat, MediaAsset
AuditLog (actor, action, target_type/id, changes, ip, at)
```

Notes on key tables:

- **Attendance**: `AttendanceSession(batch, date, topic)` + `AttendanceRecord(session, student, status, marked_by)` with `UNIQUE(session, student)`. Sessions make "who attended on a date" queryable and prevent duplicate rows.
- **Enrollment** status: `inquiry → pending → active → completed | withdrawn | cancelled`. `UNIQUE(student, program, batch)` where active, via partial unique index.
- **Certificate** fields: `certificate_number` (`RB-YYYY-NNNNNN`, sequential, **not secret**), `verification_code` (non-guessable, `secrets.token_urlsafe(16)`, unique), recipient display name **snapshot**, program name snapshot, issuer, issue_date, optional completion_date/duration/instructor/grade, `status` (valid/revoked/superseded), `issued_by`, `revoked_by`, `revoked_at`, `revocation_reason` (internal, never public). DB check: revoked ⇒ revoked_at not null. Snapshots mean later student-name edits do not silently alter an issued certificate.
- **StaffProfile**: `staff_id` (unique, human-readable, internal), `verification_code` (non-guessable, unique), designation, organization, status (active/inactive/former), start/end dates, `public_photo` (only shown if `photo_approved`), `public_verification_enabled`. Private notes are admin-only.
- **Commerce**: purchasable unit is **ProductVariant**; every product has at least one (default) variant holding `sku` (globally unique), `price` (Decimal(12,2), `>= 0` check), `stock_on_hand` (check `>= 0`), `low_stock_threshold`. The product API flattens the default variant into `sku/price/available_quantity` for single-variant products (matches the brief's example) and adds a `variants` array when more than one exists. `StockMovement` is the append-only ledger (`receipt, sale, adjustment, return, reservation_release`) with `delta`, `reason`, `order_item` link, `created_by`; `stock_on_hand` is a locked, cached sum updated only through `inventory.apply_movement()`.
- **Order**: `order_number` (human-readable, e.g. `RK-2026-000123`), internal `id` (UUID, used in API paths to prevent enumeration), `status` (`pending, confirmed, processing, shipped, delivered, cancelled, returned`) with an allowed-transition table in code, `payment_status` kept **separate** (`unpaid, pending_verification, paid, failed, refunded, cancelled`), money fields `subtotal, discount_total, shipping_total, grand_total, currency="NPR"`, contact + delivery address snapshot, `idempotency_key` with `UNIQUE(user_or_session_key, idempotency_key)`.
- **OrderItem** snapshots: `product_name, sku, variant_label, unit_price, quantity, line_total`; FK to variant is `PROTECT`/nullable-on-delete so history survives catalog edits.
- **Event** vs **Opportunity**: two models. `Event` carries `robokart_relationship` (`organized`, `managed_for_partner`, `supported`, `participating`, `external_listing`) and `organizer_name/type`, `location_type`, `country`, timezone-aware `starts_at/ends_at`, registration deadline, `official_url`, `status` (draft, published, registration_open, full, completed, cancelled, expired), `featured`, `source_checked_at`. `Opportunity` (scholarship/internship/etc.) shares a common abstract base. Internal **client event-management projects** are *not* public events: they arrive as `Inquiry(type=event_management)` and, later, optional `EventProject` ops records (not in scope until requested).
- **CommunitySubmission**: status `pending` default; `submitted_by` optional (anonymous allowed if [ASK #9]) with contact email for corrections; stores proposed content fields; approval runs a service that creates/updates the Event or Opportunity as draft→published and writes `ModerationLog(actor, action, from→to, note)`.
- **Inquiry**: single table with `type`, common contact fields, `message`, `organization`, `consent_given` + `consent_text_version`, type-specific data in a validated JSON `details` field (serializer validates required keys per type), `status` (new, in_progress, resolved, spam), `source_page`, `created_at`, internal `assigned_to`/notes (admin-only). Honeypot field + throttle.
- **Content**: `SiteSettings` (singleton: contact details, social links, policy text refs), `SiteStat` (label/value/source_note/verified flag/order; **approved figures are editable data, never hard-coded**), `Page` (slug, blocks as structured JSON or markdown, status), `Article`.

Database-level protections: unique constraints (SKU, slugs, verification codes, certificate numbers, `(session, student)`), check constraints (non-negative stock/price/quantity>0, status/date consistency), partial unique indexes, FK `PROTECT` on financial and certificate history, indexes on every public list filter/sort column.

## 7. Critical workflows (service layer)

1. **Place order** (`commerce.services.create_order`): one `transaction.atomic`; lock variants with `select_for_update()` **ordered by id** (avoids deadlocks); re-read price from DB; validate `is_active`, published, quantity ≤ available and per-order max; compute totals with `Decimal`; reject any client money fields; snapshot items; write `sale` `StockMovement`s; create `PaymentRecord(unpaid|pending_verification)`; honour `Idempotency-Key` (replay returns the original order). Stock deduction happens at order creation (COD/bank transfer) and is **released automatically on cancel/expiry** **[DECISION]**; unpaid bank-transfer orders auto-cancel after a configurable window **[ASK]**.
2. **Payment**: `PaymentRecord` + `PaymentProvider` interface (`manual`, `cod` implemented; `esewa`/`khalti` are stubs that raise `NotConfigured`). Only an admin action or a server-to-server provider verification can move to `paid`. There is **no endpoint that accepts a frontend "success" callback as proof**.
3. **Issue certificate** (`certificates.services.issue`): requires `Enrollment.status=completed` and a CompletionRecord; one valid certificate per enrollment (partial unique index); generates number and code with retry-on-collision; writes AuditLog. **Revoke**: requires reason, sets status, audit. **Reissue** creates a new certificate and marks the old `superseded` with link.
4. **Public verification**: lookup by code; returns only allowlisted fields. Revoked → `valid:false, status:"revoked"`; superseded → `valid:false, status:"superseded"` plus `superseded_by_code` is **not** exposed by default **[DECISION]**; unknown → uniform `404 not_found`. Each lookup writes `CertificateVerificationLog` (timestamp, result, hashed IP, user-agent truncated) — no personal data about the verified student.
5. **Moderation**: submissions are never public; state machine with log (see §6).

## 8. Security considerations (checklist)

- Object-level permissions + actor-filtered querysets (IDOR); UUIDs for orders; certificate/employee lookups by high-entropy codes only.
- Public serializers allowlist-only; tests assert exact key sets for certificate and employee verification responses.
- Throttles (DRF `ScopedRateThrottle`): `auth_login`, `password_reset`, `verify_public`, `inquiry_create`, `submission_create`, `order_create`. Verification throttle also slows code-guessing.
- Throttle cache: LocMemCache is per-process and ineffective under gunicorn workers. **[DECISION]** use Django's **database cache table** (no new infrastructure); Redis only if you later approve it.
- File uploads: size cap, extension+content-type allowlist, Pillow re-encode/verify, randomised filenames, no SVG/HTML uploads. Private documents (none planned) would use non-public storage.
- No tracebacks to clients: custom DRF exception handler returns `{detail, code, errors?}`; `DEBUG=False` in prod.
- Production settings: HTTPS redirect, HSTS, secure cookies, restricted hosts/CORS, `SECURE_*`, logging, no secrets in repo.
- Admin: only staff with a role; sensitive model fields hidden per role; audit log read-only; generated/identifier fields read-only. Optional admin 2FA recommended **[ASK]** (adds a dependency; `django-otp` is free).
- Audit: AuditLog for role changes, certificate issue/revoke, staff verification-status changes, order/payment status changes, stock adjustments, moderation decisions, bulk admin actions, inquiry status changes.
- Privacy: collect only what operations need **[ASK #5]**; guardian data only for minors; no DOB unless required; retention/deletion process documented in README.
- Backups & migrations: documented `pg_dump` schedule and migration procedure (Milestone 7).

## 9. API structure

Follows the brief's endpoint map exactly; full detail in `API_CONTRACT.md`.

- Public read: `/site/settings/`, `/pages/`, `/programs/`, `/services/`, `/saas-products/`, `/articles/`, `/products/`, `/categories/`, `/events/`, `/opportunities/`
- Public write (throttled): `POST /inquiries/`, `POST /community/submissions/`, `POST /orders/` (guest vs auth per [ASK #1])
- Verification: `/verify/certificates/{code}/`, `/verify/employees/{code}/`
- Auth: `/auth/csrf/` (added), `/auth/login/`, `/auth/logout/`, `/auth/me/`, optional register / password-reset
- Self-service: `/me/profile/`, `/me/enrollments/`, `/me/batches/`, `/me/attendance/`, `/me/orders/`, `/me/orders/{id}/` (+ `/me/certificates/` added)
- Admin: `/admin/<resource>/` per resource, plus `/admin/community/...`
- Docs: `/api/schema/`, `/api/docs/`

Additions beyond the brief are listed in `API_CONTRACT.md §Changes from brief` so the frontend is told, not surprised. Conventions: the brief's pagination envelope, error envelope `{detail, code, errors?}`, ISO-8601 with offset, `YYYY-MM-DD` dates, decimal-string money, string IDs.

## 10. Testing strategy

- `pytest` + `pytest-django`, factories (`factory_boy`) for fixtures. One command: `pytest`.
- Business-rule tests listed in the brief and the build prompt: role boundaries, instructor limited to assigned batches, student limited to own records, revoked certificate never valid, exact-key-set tests for public verification responses, client-supplied price ignored, price snapshot survives price change, **concurrent orders cannot oversell** (`TransactionTestCase` + threads against real PostgreSQL), idempotent order replay, payment-state transition rules, unapproved submissions invisible publicly, unauthenticated/unauthorised admin access denied, throttle responses (where practical), upload validation, audit entries written.
- Schema test: `spectacular --validate` runs in CI/test so the OpenAPI file never rots.
- Concurrency tests require PostgreSQL (not SQLite); this is documented in the README.

## 11. Milestones

Using your prompt's numbering (the brief's numbering is shifted by one; mapping is in the last column).

| # | Scope | Brief ref |
|---|---|---|
| 0 | This plan, `API_CONTRACT.md`, `INTEGRATION_NOTES.md`, `OPEN_DECISIONS.md` | — |
| 1 | Foundation: project, PostgreSQL config, custom user + roles **before first migration**, DRF, session auth + CSRF, error handler, throttling, OpenAPI, `content` slice (site settings, pages) and **programs list** as the first working vertical slice, `.env.example`, README, CI-style test command | M1 |
| 2 | Academy: students, guardians, programs, batches, enrollment, instructors, attendance, assessments/completion, `/me/*` academy endpoints, admin | M2–M3 |
| 3 | Certificates (issue/verify/revoke/QR) and employees (profiles/verification) | M3–M4 |
| 4 | Commerce: catalogue, variants, inventory ledger, orders, payments, shipping, admin | M5 |
| 5 | Events, opportunities, articles, community submissions, moderation | M6 |
| 6 | Inquiries, services, SaaS, content polish, admin polish | M7 |
| 7 | Security review, permission matrix tests, docs freeze, deployment/backup guide | M7–M8 |

Integration-slice order for the frontend (brief Part F §20): site settings/programs → products → orders → auth → academy → certificates/employee verification → events/community → inquiries/services/SaaS. To make this possible, the **vertical-slice endpoints are pulled forward**: Milestone 1 ships site settings + programs; the product catalogue is published read-only as soon as the commerce models exist (**early in Milestone 4**, before orders). If you want products earlier for frontend work, I can ship a read-only catalogue slice right after Milestone 1 — tell me.

Each milestone ends with: completed functionality, models/endpoints, files, migration status, test results (actually run or explicitly not), run instructions, frontend requirements, remaining issues, next milestone.

## 12. Seed / demo data

`python manage.py seed_demo` (idempotent, dev-only, refuses to run when `DJANGO_DEBUG=False` unless `--force`). Creates a few sample programs, products, one sample event, example service/SaaS showcase rows and demo community entries, **all flagged `is_demo=True` and titled "[DEMO]"**. It never creates fake employees, students, orders, partners, or testimonials, and never touches production data automatically.

## 13. Deployment considerations

Conventional VPS or managed hosting; gunicorn behind nginx or the host's proxy; PostgreSQL; `collectstatic` + whitenoise; media on local disk initially (storage abstraction allows S3-compatible later). Provider is **not** assumed ([ASK #11]). Backups: nightly `pg_dump` + media rsync, restore tested. Migrations: `migrate` as a deploy step; backward-compatible migrations for zero-downtime where practical. Logging to stdout. Health endpoint `/api/v1/health/` (added).

## 14. Risks and what I'm not assuming

- Payment methods, delivery areas/charges, guest checkout, certificate authority, public employee fields, who may publish community content are **business decisions** and are in `OPEN_DECISIONS.md` with the default I will use if you don't answer (all conservative: least data disclosed, most manual control).
- Brief statistics, proposal cost ranges and achievements are stored as editable content; the API never hard-codes them and does not publish cost ranges.
- No online payment is simulated.
