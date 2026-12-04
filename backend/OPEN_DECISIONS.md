# Decisions log and open questions

## Answered (2026-11-03)

| # | Decision | Consequence |
|---|---|---|
| 1 | **Only registered users can check out.** | `POST /orders/` requires login; no guest orders; `order.user` is required. Customer self-registration + email verification needed in Milestone 4 |
| 2 | **Payments (revised 2026-11-03): no merchant accounts yet, so a QR-screenshot flow.** eSewa/Khalti/ConnectIPS/Fonepay gateways later. Cash on delivery is **not** offered. | Methods `qr_payment` and `bank_transfer`. A placeholder QR image appears only after clicking **Pay now**; customer uploads a payment screenshot; staff verify against the real statement. Screenshots are never auto-trusted. Gateway support stays behind the same payment-provider interface for later |
| 13 | **cPanel host has PostgreSQL** (confirmed). | Design stands |
| 16 | **Local-first**: finish and test everything on the local machine; hosting/production testing last. Domain name to be supplied later. | Deployment docs stay drafts until then |
| 6 | **Admin and mods can revoke certificates.** | Interpreting "mods" as the `academy_manager` role (plus admin, super_admin). Instructors cannot issue/revoke. Tell me if "mods" means a different role |
| 11 | **Own domain; frontend on Netlify; backend on custom cPanel hosting.** | Same-site cookie sessions are viable if the API is on a subdomain of the same domain (e.g. `www.example.np` -> Netlify, `api.example.np` -> cPanel). Netlify preview URLs (`*.netlify.app`) are cross-site and will NOT carry the session cookie. See INTEGRATION_NOTES and README (cPanel) |

## Still open

Backend defaults apply until answered. Defaults are conservative: least data disclosed, most manual control. "Blocks" = what cannot be finalised without an answer.

| # | Question | Default used meanwhile | Blocks |
|---|---|---|---|
| 3 | Serviceable districts and delivery charges? | Shipping total `0.00` with a "to be confirmed" note; `ShippingRate` table by district planned | Order totals, shipping display |
| 4 | Course enrollment: online, inquiry-based, or both? | `enrollment_cta = inquiry` for every program | Enrollment flow |
| 5 | Which student fields are truly required? | Minimal: name, email, phone, institution, level; guardian only for minors; no DOB | Student model/forms |
| 7 | Exact employee fields shown by public verification? | name, designation, organization, status, checked_at; photo only if approved | Employee verification page |
| 8 | Who can publish community events/opportunities? | event_editor, admin, super_admin | Moderation roles |
| 9 | Can community members submit, or editors curate only? | Submissions endpoint exists, always pending; can be disabled by a setting | Submission form visibility |
| 10 | Which SaaS products are public, with official names/URLs? | None listed; admin adds them | SaaS page content |
| 13b | Does the cPanel host also provide Python app support (Passenger / *Setup Python App*) and SSH? | Assumed yes | Deployment only (last phase) |
| 14 | Exact domain names for frontend and API | not needed locally; `www.<domain>` + `api.<domain>` assumed for later | Production settings only |
| 15 | Merchant accounts (eSewa/Khalti/ConnectIPS/Fonepay) | none; manual QR flow instead | Online gateway integration (future) |
| 17 | What are the real bank/QR payment details and the exact payment instructions text? | placeholder QR + generic text, editable in Admin | Real payments |
| 18 | Should employee public verification show `designation`, or only name + status? | name, designation, organization, status, approved photo | Employee verification page |
| 19 | May a revoked certificate be re-issued fresh for the same enrollment? | Yes, by a manager (new number and code), audited | Policy |
| 12 | Real photos, products, course details, policies, approved statistics? | None invented; demo records are marked `[DEMO]` | Real content |

Also needed before launch (cost/security): SMTP/email provider for password reset and order emails; whether to require 2FA for staff admin accounts (`django-otp`, free).
| 20 | Delivery pricing (by district/weight) and which areas you deliver to | one flat fee in Admin → Commerce settings (default 0) | Real shipping charges |
| 21 | How long may a customer take to pay before an unpaid order is cancelled? | 48 hours (`UNPAID_ORDER_TIMEOUT_HOURS`), run by a cron job | Stock release timing |
| 22 | Refund and return policy (restock returned items? partial refunds?) | refunds recorded manually; returns not restocked automatically | Policy pages, workflow |
| 23 | Do you want mandatory email verification before ordering? | not required | Registration flow, SMTP choice |
