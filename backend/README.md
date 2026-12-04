# Robokart Backend

Django + Django REST Framework + PostgreSQL API for Robokart Innovation Academy. API prefix `/api/v1/`. Specification: see the shared brief; design: `BACKEND_IMPLEMENTATION_PLAN.md`; API: `API_CONTRACT.md` and `/api/docs/`.

## Status: Milestone 4 (shop: products, inventory, orders, payments) — **written but not yet run**

The code was authored in a sandbox with no network or PostgreSQL, so nothing here has been executed. Expect to fix small issues on first run; send me the output and I'll correct them. In particular, **no migration files are committed yet** — generate them once (see below) *before* any other migration so the custom user model is first.

Milestone 4 adds the product catalogue with variants, an append-only stock ledger, orders with server-side pricing, coupons, QR/bank-transfer payment with private screenshot upload and staff verification, delivery tracking, customer registration/password reset, and a cron command for expiring unpaid orders. Milestone 3 adds certificate issue/revoke/reissue with QR verification, a verification log, and staff profiles with public employee verification (see `API_CONTRACT.md` section 14). Milestone 2 adds students, guardians, batches, instructor assignment, enrollment (capacity + transition rules), attendance, assessments, completion records, `/me/*` student endpoints, the staff `/admin/*` API and a role-aware Django Admin. Milestone 1 provides: project/settings (base/dev/test/prod), custom `User` (email login) + `Role`/`UserRole`, role → Django group/admin-permission sync, session+CSRF auth endpoints, uniform error shape, pagination, throttling, OpenAPI, audit log, public `site/settings`, `pages`, `programs`, `health`, admin for these, `seed_demo` and `init_site_settings` commands, tests.

## Setup

```bash
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # edit DATABASE_URL, secret key
createdb robokart               # or via psql; user/password must match DATABASE_URL

# FIRST TIME ONLY — generate initial migrations (custom user model comes first)
python manage.py makemigrations accounts audit content academy certificates employees commerce
python manage.py migrate
python manage.py createcachetable   # database cache used by throttling
python manage.py init_site_settings
python manage.py createsuperuser
python manage.py seed_demo          # optional [DEMO] data, DEBUG only
python manage.py runserver
```
Commit the generated `migrations/` folders. Then `pip freeze > requirements.lock`.

- API docs: http://localhost:8000/api/docs/  — schema: http://localhost:8000/api/schema/
- Admin: http://localhost:8000/admin/

## Tests

Needs a reachable PostgreSQL (JSON containment lookups and, later, row-locking tests need it).
```bash
pytest
```
Uses `config.settings.test` (local-memory cache, fast password hasher). The DB user needs permission to create a test database.

## Auth summary

Session cookie + CSRF. `GET /api/v1/auth/csrf/` → token; send `X-CSRFToken` on unsafe requests with `credentials: "include"`. Details in `API_CONTRACT.md` §2.

## Roles

Defined in `apps/accounts/constants.py`. Assigned only by super admins (Admin → Users). Roles automatically set `is_staff`, Django groups and admin model permissions (`ROLE_MODEL_PERMISSIONS`); extend that map as new models arrive.

## Conventions

Public serializers use explicit field allowlists; every view must declare permissions (the global default is `IsAuthenticated`); multi-step operations go in `services.py` inside `transaction.atomic`; no secrets in git.

## Known gaps

Password reset/registration endpoints, all other academy/commerce/events/community/inquiry features (later milestones), email delivery configuration, committed migrations and lock file.

## Scheduled job (later, on the server)

`python manage.py cancel_unpaid_orders` — run hourly from cron. Locally you can run it by hand.

## Private files

Payment screenshots are stored under `PRIVATE_MEDIA_ROOT` (default `./private_media`), never served by URL. Keep that folder outside any web-served directory in production.

## Deployment on cPanel (do this last, after everything works locally)

See `DEPLOYMENT_CPANEL.md`.
