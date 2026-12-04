# Robokart frontend/backend integration audit

Audit target: `robokart-frontend-m6` + `robokart-backend-m4` uploads

## Verdict

The projects share a sensible architecture (Next.js App Router + TypeScript calling a Django REST Framework API), and the backend is already the right source of truth for validation, permissions, prices and stock. They are **not a complete integrated product yet**. Several frontend repositories call routes that do not exist in the supplied backend, and some request/response contracts differ.

Do not replace either project. Keep the existing frontend and backend, integrate through the frontend API repository layer, and add the missing Django apps/endpoints in a separate backend milestone.

## Changes applied in this integration preview

1. Frontend CSRF handling now calls `GET /auth/csrf/`, reads `csrf_token` from JSON and sends it as `X-CSRFToken` on every browser-side write. This matches the backend's `CSRF_COOKIE_HTTPONLY=True` setting and avoids stale tokens after Django rotates the token at login.
2. Frontend auth responses are normalised from backend `name` to the UI's `display_name`; backend `roles`, `permissions` and `email_verified` are retained.
3. Checkout now requires a signed-in session, redirects anonymous users to `/login?next=/checkout`, sends the backend's `qr_payment` / `bank_transfer` values, and supplies an `Idempotency-Key` UUID.
4. Account repository adapters map backend academy and order payloads to the shapes already consumed by the UI:
   - `full_name` → `display_name`
   - `program.title` → `program_title`
   - `start_date` / `end_date` → `starts_on` / `ends_on`
   - `instructors[]` → display string
   - `grand_total` → `total`
   - attendance `batch_id` → the UI's batch label
5. Frontend CSRF tests were updated for the JSON bootstrap flow.

The checkout currently creates an order but does **not** yet implement the backend's Pay Now / payment-instructions / payment-proof screens. It tells the customer to contact Robokart to arrange payment instead of pretending that payment is complete.

## Confirmed route coverage

### Implemented in the backend and called by the frontend

- `GET /site/settings/`
- `GET /pages/` and `GET /pages/{slug}/`
- `GET /programs/` and `GET /programs/{slug}/`
- `GET /categories/`
- `GET /products/` and `GET /products/{slug}/`
- `POST /orders/`
- `GET /me/orders/` and `GET /me/orders/{id}/`
- `GET /auth/csrf/`, `POST /auth/login/`, `POST /auth/logout/`, `GET /auth/me/`
- `GET /me/profile/`, `/me/enrollments/`, `/me/batches/`, `/me/attendance/`
- `GET /verify/certificates/{code}/` and `GET /verify/employees/{code}/` (backend exists; matching frontend verification pages are absent)

### Frontend calls routes that are absent from this backend ZIP

These are not fixable by changing the URL alone. They need backend models/serializers/views/permissions/tests and migrations, or the frontend feature must remain disabled until those APIs exist.

- `/services/`
- `/saas-products/`
- `/articles/` and `/articles/{slug}/`
- `/inquiries/`
- `/events/` and `/events/{slug}/`
- `/opportunities/` and `/opportunities/{slug}/`
- `/community/submissions/`

The backend implementation plan describes future `events`, `community`, `inquiries` and `services` apps, but those apps are not present in the supplied backend source tree. `content` currently routes only site settings and pages.

## Remaining contract mismatches / unfinished work

1. **Customer registration:** backend has `POST /auth/register/`; frontend has no registration UI/repository. Checkout is login-required, so a new customer currently has no self-service path to create an account from this frontend.
2. **Order payment:** backend implements payment-instructions, payment-proof upload and cancellation actions on `/me/orders/{id}/...`; frontend has not implemented these actions/screens.
3. **Verification UI:** backend certificate and employee verification endpoints exist, but frontend route pages for the QR destinations are absent.
4. **Certificates:** backend has `/me/certificates/`; frontend has no corresponding repository/UI.
5. **Site settings/content:** frontend page sections still contain static content and may not consume all editable fields in `SiteSettings`. This needs a field-by-field content audit before launch.
6. **Product variants:** backend supports variants; frontend cart currently stores only product IDs/slugs and quantity. It can order the backend's default variant, but cannot let a customer choose a variant yet.
7. **Attendance display:** backend returns `batch_id`, not a batch name. The preview maps this to `Batch <id>`; a proper label needs a batch lookup or an expanded backend response.
8. **Registration / login / CSRF:** the CSRF code path has been patched, but it still needs a live browser test against the configured Django origin and actual cookie settings.
9. **Database migrations:** no app migration directories were present in the backend ZIP. Generate and commit migrations for all custom apps before deployment; do not rely on production `migrate --run-syncdb` as a substitute for a migration history.
10. **Documentation drift:** both API contracts and integration notes still contain draft/phase-zero language that contradicts the code now present. Update them from the running OpenAPI schema after the first live integration test.

## Recommended deployment topology

Use subdomains under one registrable domain, as the backend integration notes already propose:

- Frontend: `https://www.example.com` (Netlify)
- Backend: `https://api.example.com` (cPanel)

Frontend `.env.production`:

```dotenv
NEXT_PUBLIC_API_BASE_URL=https://api.example.com/api/v1
NEXT_PUBLIC_SITE_URL=https://www.example.com
NEXT_PUBLIC_MEDIA_HOSTS=api.example.com
```

Backend `.env` (replace the example domain):

```dotenv
DJANGO_SETTINGS_MODULE=config.settings.prod
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=api.example.com
CORS_ALLOWED_ORIGINS=https://www.example.com
CSRF_TRUSTED_ORIGINS=https://www.example.com
FRONTEND_BASE_URL=https://www.example.com
SESSION_COOKIE_DOMAIN=.example.com
CSRF_COOKIE_DOMAIN=.example.com
```

Use HTTPS on both subdomains. Never use `CORS_ALLOW_ALL_ORIGINS` with credentialed cookies. Netlify deploy previews are a different site and should not be used to validate session-cookie checkout.

For local development, use frontend `http://localhost:3000` and backend `http://localhost:8000`, with those exact origins in `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`.

## Verification status

- Backend Python syntax compilation: passed (`python -m compileall`).
- Backend Django tests: **not run**; Django/DRF dependencies are not installed in the inspection environment.
- Frontend typecheck, lint, unit tests and production build: **not run**; frontend dependencies are not installed in the inspection environment and no lockfile was included in the frontend ZIP.
- Live API / browser / cookie / database integration: **not run**; no running Django server or database was supplied.

This archive is an integration-preview patch, not a claim that all site features are production-ready.
