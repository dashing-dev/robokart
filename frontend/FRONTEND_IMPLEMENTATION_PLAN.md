# Robokart Frontend — Implementation Plan

Status: **Phase 0 (plan) — awaiting go-ahead for Milestone 1**
Date: 2026-11-02
Owner: Frontend (Next.js) workstream. Backend (Django) is a separate workstream and is not edited from here.

Related documents: `API_CONTRACT.md` (frontend-facing mirror of the shared contract) · `INTEGRATION_NOTES.md` (backend dependencies, open decisions) · `assets-source/` (untouched copies of the brief and logo).

---

## 1. Repository assessment

| Item | Finding |
|---|---|
| Repository state | Empty. No git repo, no `package.json`, no existing code. Only the brief was present in the working directory. |
| Toolchain available | Node 22.23, npm 10.9, pnpm 10.28 |
| Decision | Initialize cleanly in `frontend/`. Package manager: **pnpm** (lockfile committed). Node pinned via `.nvmrc` / `engines`. |
| Versions | Use the latest stable Next.js, React, Tailwind and TypeScript **at scaffold time**, verified against the registry, then pinned exactly and recorded in the README. (Not guessed in this document.) |
| Backend | Not available yet. No OpenAPI schema, no sample data. Everything touching the API is therefore built against the contract in the brief and marked unverified. |

Nothing existing is overwritten. Source assets are preserved in `assets-source/` and are never modified.

## 2. Logo assessment

Inspected `robokart_logo.jpg`.

- **Format/size:** 1254 × 1254 JPG, near-white (`#FEFEFE`) background, artwork occupies roughly x 66–1218, y 408–800. Roughly two thirds of the canvas is empty margin.
- **Composition:** Wordmark "ROBOKART" with a tyre as the **O** and a red quadcopter frame as the **K** beside a snow-capped mountain (the Nepal reference). Below: "INNOVATION ACADEMY" in wide-tracked navy caps, then "ROBOTICS | DRONES | AVIATION | AI | STEM".
- **Sampled brand colours:** navy `#001942`, red `#C50405`. The brief's suggested tokens (`#10264A`, `#C91F26`) are close but softer; the logo's real values are darker and more saturated. **Decision: use the sampled values** so the UI matches the mark.
- **Constraints this creates**
  1. It is a JPG on an off-white box, so it can only sit on a pure white surface without a visible halo. The header and logo areas therefore stay white. No reversed or tinted logo (no CSS filters, per the brief).
  2. The full lockup is illegible below about 160 px wide. The header needs the wordmark portion only (cropped from the same file, not redrawn). Footer and about page can use the full lockup.
  3. JPEG artefacts are visible at larger sizes. Hero-scale use is not recommended.
- **Ask to the Robokart team:** a vector (SVG) or transparent PNG, plus an approved reversed (white-wordmark) version for dark navy sections. Until then I will crop (not alter) the supplied JPG, and flag cropping for your approval.

### Contrast findings (computed, WCAG 2.x)

| Pair | Ratio | Use |
|---|---|---|
| Navy `#001942` on white | 17.3 | Fine for all text |
| Red `#C50405` on white | 6.2 | Fine for text/links/buttons |
| White on red | 6.2 | Fine for buttons |
| Brief's muted `#687386` on white | 4.8 | Passes AA |
| Brief's muted `#687386` on soft neutral `#F4F6F8` | **4.4** | **Fails AA for body text** → darken muted text to about `#5B6577` |
| Red on navy | **2.8** | **Never** use red text/icons on navy |
| Mid-grey `#8A95A8` on white | 3.0 | Decorative/disabled only |

## 3. Architecture

### 3.1 Principles
1. Django is the source of truth for prices, stock, permissions, enrollment and certificate validity. The frontend renders and submits; it never decides.
2. Server Components by default; Client Components only where interaction requires it (cart, filters, forms, menus, gallery).
3. All HTTP goes through one typed API layer. No URL strings or `fetch` calls in components.
4. Mock data exists only behind an adapter, is loudly labelled, and cannot ship in a production build.
5. Content that Robokart will edit comes from the API. Static copy that is not yet CMS-backed lives in one `src/content/` folder, each file with a header noting its source and any claim needing confirmation.

### 3.2 Stack
- Next.js App Router, React, TypeScript (`strict`, plus `noUncheckedIndexedAccess`), Tailwind CSS.
- Fonts via `next/font` (self-hosted, no render-blocking third party).
- Forms: `react-hook-form` + `zod` for **UX-level** validation only. Backend errors are authoritative and are mapped back to fields.
- Tests: Vitest + Testing Library + MSW (API error states, cart, guards). Playwright for a few critical flows in Milestone 7.
- Quality: ESLint, Prettier, `tsc --noEmit`, `@axe-core` in component tests.
- No UI kit dependency. A small hand-built component set; headless primitives (Radix) only for hard accessibility problems (dialog, dropdown, tabs), added case by case.
- No state library to begin with. Cart is a small context + reducer; server data uses RSC fetch with revalidation. Revisit only if a real need appears.

### 3.3 Folder structure (inside `frontend/`)

```text
src/
  app/
    (site)/           # marketing + content routes, shared header/footer
    (shop)/           # shop, cart, checkout
    (account)/        # authenticated area, guarded layout
    (verify)/         # public verification
    layout.tsx  not-found.tsx  error.tsx  sitemap.ts  robots.ts
  components/
    ui/               # Button, Link, Input, Select, Field, Dialog, Tabs, Badge, Skeleton, ...
    layout/           # Header, MobileNav, Footer, Container, PageHeader, Breadcrumbs
    sections/         # homepage and landing sections
    shop/  community/  academy/  forms/  states/
  lib/
    api/
      client.ts       # the only place that calls fetch
      errors.ts       # ApiError, parsing of {detail, code, errors}
      endpoints.ts    # every path, in one file
      types/          # hand-written until OpenAPI exists, then generated
      repositories/   # programs.ts, products.ts, events.ts, ... (typed functions pages call)
      adapters/mock/  # fixtures, DEV ONLY, never imported by production code paths
    auth/  cart/  format/  seo/  config/
  content/            # static copy with provenance headers
  styles/             # tokens.css, globals
tests/
public/
```

### 3.4 API integration architecture

- **Two base URLs, deliberately:**
  - `NEXT_PUBLIC_API_BASE_URL` — used by the browser.
  - `API_INTERNAL_BASE_URL` — server-only (no `NEXT_PUBLIC_`), used by Server Components. Lets SSR hit Django over a private network and never leaks to the bundle.
- `client.ts` handles base URL, JSON, timeouts, retry (idempotent GETs only, bounded backoff), credentials, CSRF header when the agreed auth design needs it, and error parsing into `ApiError { status, code, detail, fieldErrors }`.
- Repositories are the only thing pages import. Each returns typed data or throws `ApiError`.
- **Mock mode:** `NEXT_PUBLIC_API_MODE=mock` swaps in the mock adapter. Every mock record carries `__fixture: true`; the UI shows a persistent "Development fixture data" banner; `next build` fails if mock mode is set with `NODE_ENV=production`. Mock data is never shown as a real event, product or achievement.
- **Caching:** public content uses `fetch` revalidation with tags (programs, products, events) so editors' changes appear within a bounded delay. Anything user-specific is uncached.
- **Auth (pending agreement, see INTEGRATION_NOTES §1):** my recommendation is **one site origin**, with Next.js `rewrites` proxying `/api/v1/*` to Django. That is plain request forwarding, not business logic. It gives HTTP-only same-site session cookies, avoids cross-site CSRF/CORS complexity, and keeps tokens out of JS. If the backend deploys on a separate origin, the client supports `credentials: "include"` with explicit CORS/CSRF. No tokens in `localStorage` under either option.
- **Route guards** (middleware / layout checks) are UX only. Every protected call is re-enforced by Django.

### 3.5 Cart and checkout model
- Cart stores **only `product_id` (and variant id if the API defines one) + quantity** in `localStorage`. No prices, no totals.
- Display data (name, image, current price, stock) is fetched from the API when the cart renders.
- Checkout submits product IDs + quantities + customer/address + payment method, and renders the backend's returned order and price breakdown.
- **Gap:** the brief defines no endpoint for pricing a cart *before* an order exists. I will not compute totals client-side and present them as fact. See INTEGRATION_NOTES §2 for the request. Until then the cart shows per-line backend prices and labels any subtotal "estimated — final total confirmed at checkout".
- Handles: out-of-stock, quantity reduced, price changed, rejected order, duplicate-submit (idempotency key sent only if backend supports it).

## 4. Design direction

**Concept: "the spec sheet."** Robokart builds things; the site should look like it was drafted by people who build. Editorial hierarchy with engineering-drawing discipline: hairline rules, numbered sections, monospaced labels for data, squared corners, asymmetric grids. Not a landing-page template.

### 4.1 Tokens (to be validated visually in Milestone 1)

| Token | Value | Notes |
|---|---|---|
| `navy-900` | `#001942` | Sampled from logo. Headings, dark sections |
| `navy-700/500` | derived tints | Secondary text, rules on dark |
| `red-600` | `#C50405` | Sampled. **Signal colour**: primary CTA, active state, one accent per view |
| `ink` | `#151922` | Body text |
| `muted` | `#5B6577` | Adjusted to pass AA on both white and soft neutral |
| `surface` | `#FFFFFF` | Default |
| `surface-soft` | `#F4F6F8` | Alternate bands |
| `rule` | `#E4E8EE` | Hairlines |
| Focus ring | 2px navy + 2px white offset | Visible on light and dark |

Navy is structural, red is used sparingly (a section with five red elements has stopped using red as a signal). No gradients for decoration.

### 4.2 Typography (proposal)
- **Headings:** Archivo (variable; width and weight axes give a confident, engineered feel that sits near the logo's geometric caps without copying it).
- **Body/UI:** IBM Plex Sans (also has a Devanagari companion, which helps the planned Nepali localization).
- **Data/labels:** IBM Plex Mono for SKUs, specs, dates, step numbers, status labels.
- Fluid type scale, body 16–18px, line length capped around 65–72ch, no oversized headings that push content below the fold. Final pairing confirmed in Milestone 1 against real renders; I will tell you if I change it.

### 4.3 Layout language
- 12-column grid, generous but disciplined whitespace, asymmetric splits (7/5, 8/4) instead of centered stacks.
- Squared corners (2–4px radius). Cards are the exception, not the structure; most content is set as ruled lists, tables and editorial columns.
- The Learn → Build → Test → Innovate → Compete → Lead model becomes a numbered horizontal sequence (a real, meaningful device, not decoration).
- The exhibition's eight-stage workflow becomes a proper timeline.
- Logo's mountain/drone/tyre imagery stays in the logo. No gear icons, circuit-board backgrounds or stock robots.
- Imagery: real photos only. Where none exist, a **clearly labelled** neutral placeholder block with a documented asset slot (aspect ratio, subject, alt text). Never stock robots.
- Motion: short opacity/translate on entry, hover states, nav transitions. Everything gated by `prefers-reduced-motion`.

### 4.4 Homepage composition (Milestone 1)
1. **Header:** wordmark crop, primary nav (Academy · Shop · Engineering · Events · Community · About), CTAs *Explore Courses* and cart icon with an accessible label and count.
2. **Hero:** a direct statement about building real technology rather than studying theory; one primary CTA, one secondary. Real photo slot on the right (placeholder until supplied).
3. **Four paths** (Learn / Shop / Build with us / Community) as a ruled index, not four identical cards. Partner path surfaced beside it.
4. **Credibility strip:** only figures delivered via site settings and marked approved; concise (3–4 items), omitted entirely if none are approved.
5. **How we teach:** the six-step sequence and the hands-on emphasis, stated as the proposal states it (no invented percentages beyond the source's "approximately 80%").
6. **Programs:** live from `/programs/`, with an honest empty state.
7. **Engineering and R&D:** presented as research directions, explicitly not as finished or deployed products.
8. **Institutions and exhibitions:** the partnership + exhibition offer with "Request a quotation".
9. **Events and community:** live from the API, with empty state; never fixtures presented as real.
10. **Software:** from `/saas-products/`, status-aware (live/beta/coming soon).
11. **Inquiry CTA** and the full footer (contact details, service links, shop policies, community, social, certificate and employee verification, privacy/terms).

## 5. Route architecture

Derived from the brief's route list, with additions marked **+**. Rendering: **S** = server component with revalidation, **C** = client-heavy, **A** = authenticated (never cached).

| Route | Purpose | Render | Data | Milestone |
|---|---|---|---|---|
| `/` | Home | S | settings, programs, events, saas | 1 |
| `/about` | About, leadership | S | settings/pages | 2 |
| `/academy` | Academy overview | S | pages, programs | 2 |
| `/academy/programs` | Listing + filters (URL params) | S | programs | 2 |
| `/academy/programs/[slug]` | Program detail + enquiry | S | program | 2 |
| `/academy/partnerships` | Institutional partnerships + enquiry | S | pages | 2 |
| `/academy/exhibitions` | Exhibition offer, workflow, quotation CTA | S | pages | 2 |
| `/engineering` | Overview | S | services | 3 |
| `/engineering/services` | Service list + enquiry | S | services | 3 |
| `/engineering/projects` | R&D / project showcase | S | **no endpoint yet** | 3 |
| `/software`, `/software/[slug]` | SaaS showcase | S | saas-products | 3 |
| `/events` | Robokart-organized / managed events | S | events | 5 |
| `/events/[slug]` | Event detail, relationship label | S | event | 5 |
| **+** `/events/management` | External event-management service + enquiry | S | services | 3 |
| `/community` | Hub landing | S | events, opportunities | 5 |
| `/community/events`, `/[slug]` | Curated external events, national/international filter | S | events | 5 |
| `/community/opportunities`, `/[slug]` | Scholarships, internships, etc. | S | opportunities | 5 |
| `/community/articles`, `/[slug]` | News and announcements | S | articles | 5 |
| **+** `/community/submit` | Submission form (only if API enabled) | C | community/submissions | 5 |
| `/shop` | Catalogue, search, filters, sort | S + C filters | products, categories | 4 |
| `/shop/category/[slug]` | Category listing | S | categories, products | 4 |
| `/shop/product/[slug]` | Product detail | S | product | 4 |
| `/cart` | Cart | C | products by id | 4 |
| `/checkout` | Checkout | C | orders | 4 |
| **+** `/checkout/confirmation` | Backend-returned order result | C | orders | 4 |
| **+** `/login` (and register / reset only if backend scopes them) | Auth | C | auth | 6 |
| `/account` | Overview | A | auth/me | 6 |
| `/account/orders`, **+** `/account/orders/[id]` | Order history and detail | A | me/orders | 6 |
| `/account/academy` | Own profile, enrollments, batches, attendance | A | me/* | 6 |
| `/verify/certificate` | Code entry | C | verify | 7 |
| **+** `/verify/certificate/[code]` | Result page; **this is what the QR code should point to** | S, no-store | verify | 7 |
| `/verify/employee`, **+** `/[code]` | Same pattern | S, no-store | verify | 7 |
| `/contact` | Inquiry hub (`?type=`) | C | inquiries | 2 |
| `/privacy`, `/terms`, `/shipping-returns` | Policies | S | pages | 2 |
| Infrastructure | `not-found`, `error`, `loading`, `sitemap.ts`, `robots.ts`, OG images | | | 1 / 7 |

Notes:
- `/events` vs `/community/events`: the brief requires distinguishing Robokart-organized events from partner-managed or externally-listed ones. I will use `/events` for events where Robokart is organizer/manager/supporter and `/community/events` for the curated ecosystem hub. Each card and detail page carries an explicit relationship label. This depends on the events API exposing a Robokart-relationship field (INTEGRATION_NOTES §2).
- Verification pages must not be indexed and must not be cached.
- No staff/student **administration** screens in the first build. See §8.

## 6. Component architecture

**Primitives (`ui/`):** Button (primary/secondary/ghost, link-as-button), TextLink, Input, Textarea, Select, Checkbox, Radio, Field (label + hint + error wiring), Badge/StatusLabel, Dialog, Disclosure, Tabs, Pagination, Skeleton, Toast/Live region.

**Layout:** Container, Section, PageHeader, Breadcrumbs, Header, MobileNav (full-screen disclosure with focus trap, not a squeezed desktop menu), Footer, SkipLink.

**Domain:** ProgramList/ProgramRow, ProductGrid, ProductCard, ProductGallery, SpecTable, StockBadge, PriceDisplay (formats decimal **strings** as NPR; never parses to float for arithmetic), QuantityStepper, CartLine, OrderSummary, EventRow, DateRange, DeadlineBadge, SourceCredit (organizer + official link + "last checked"), RelationshipLabel, TimelineSteps, StatusPill (live/beta/coming soon), ImagePlaceholder (labelled, documents the missing asset).

**Forms:** one `InquiryForm` driven by an inquiry-type config (fields, consent text), with accessible error summary and server-error mapping; `CheckoutForm`; `SubmissionForm`; `VerifyForm`.

**States:** EmptyState, ErrorState (with retry), LoadingSkeletons, SuccessPanel, StaleDataNotice, FixtureBanner.

## 7. Accessibility, SEO, performance

- Semantic landmarks, one `h1` per page, skip link, visible focus, labelled inputs, error summary with focus management, `aria-live` for cart/status updates, keyboard-operable gallery and menus, 44px touch targets, no information by colour alone.
- Metadata API per route, canonical URLs, Open Graph, `sitemap.ts` built from API slugs, `robots.ts`. Structured data only where the data is reliable (Organization; Product and Event only when backing fields exist).
- Next/Image with explicit dimensions, responsive `sizes`, priority only on the LCP image; font subsets; minimal client JS; target LCP < 2.5 s, CLS < 0.1, INP < 200 ms on mid-range mobile. Budgets checked with Lighthouse in Milestone 7.
- Responsive from 360px upward; mobile is designed first, not squeezed.
- i18n: all UI strings centralised so Nepali can be added later without a rewrite (library decision deferred until localization is scheduled).

## 8. Scope boundaries

- **Not built:** a second backend, Next route handlers with business logic, client-side price/stock/validity decisions, fake payments, fake data presented as real.
- **Admin UI:** Django Admin is the operations console per the brief. I recommend **not** building admin screens in this frontend initially. If you want them, we agree role scope with the backend first.
- **Payments:** only methods the backend actually supports are shown; no payment-provider interface for unintegrated providers.
- **Inquiry forms:** no file uploads in first-contact forms (per brief).

## 9. Roadmap

Mapping your phases onto Part D's milestones:

| Milestone | Phase | Scope | Exit criteria |
|---|---|---|---|
| **M1** | 1 | Scaffold, tokens, fonts, shell (header, mobile nav, footer), UI primitives, API client + mock adapter + fixture banner, homepage, states, lint/type/test setup, README, `.env.example` | Home renders responsively; keyboard and screen-reader pass on shell; type-check/lint/tests green; mock and real modes both build |
| **M2** | 2 | About, academy, programs list/detail, partnerships, exhibitions, contact + inquiry system, policy pages | Inquiry form submits via client, maps server errors; all content traceable to the brief or API |
| **M3** | 2 | Engineering services/projects, event-management service page, SaaS showcase | Services and SaaS status-aware; "Request a quotation" flows |
| **M4** | 3 | Catalogue, filters, sort, product detail, cart, checkout, confirmation | Cart tests pass; no client-computed trusted totals; rejected-order and stock-change states designed |
| **M5** | 2/3 | Events, community hub, opportunities, articles, submission form | Source/organizer/deadline/last-checked always visible; relationship labels; correction contact |
| **M6** | 4 | Auth, account, orders, student academy view | UI guards tested; no private data without a session; logout and expiry handled |
| **M7** | 4/5 | Certificate and employee verification, a11y audit, SEO, perf, E2E, integration pass | Verification shows only API-returned fields; Lighthouse/axe results documented |

Real-backend integration happens per vertical slice as the backend delivers it, in the brief's order: public content → catalogue → orders → auth/orders → academy → verification → community → inquiries. A feature is only called **integrated** after it has been exercised against the actual Django API.

Each milestone report will include: completed work, files changed, run instructions, incomplete items, backend dependencies, decisions needed, next milestone.

## 10. Missing assets and content (requires Robokart)

**Brand:** vector/transparent logo; approved reversed logo for dark backgrounds; favicon/app icon source.
**Photography (real only):** academy labs and classes, student projects, exhibition/event photos, R&D prototypes (airboat, early-warning, UAV/VTOL) with permission to publish; team portraits only if approved.
**Content:** approved statistics (which of the proposal's figures to publish); verified student achievements with attribution; program list with levels, durations, formats and outcomes; exhibition and partnership descriptions; engineering service descriptions; SaaS product names, URLs, logos and statuses; policies (privacy, terms, shipping/returns); about-page copy and leadership bios approved for publication; correction/reporting contact for the community hub; consent wording for inquiry forms.
**Shop:** product photography, categories, specifications (all via the backend).
**Operational:** domain/hosting structure; Instagram/Facebook URLs (handle `@robokartedu` is known; full URLs are not).
