# Robokart Innovation Academy: Frontend

Next.js (App Router) + React + TypeScript (strict) + Tailwind CSS v4. Talks to the separately developed Django REST API under `/api/v1/`. See the planning documents:

- `FRONTEND_IMPLEMENTATION_PLAN.md`: architecture, routes, design direction, roadmap
- `API_CONTRACT.md`: what the frontend expects from the backend (draft, unverified)
- `INTEGRATION_NOTES.md`: backend dependencies, open decisions

## Status

**Milestone 1 source is written but has NOT been installed, linted, built or visually checked.** The workspace it was written in could not reach the npm registry, so Next.js, React and Tailwind were never installed.

What WAS checked there: the non-React logic (`src/lib`, `src/content`) type-checks under strict TypeScript; all files parse; and the API client, error parsing, formatting and mock-adapter logic passed 13 assertions run under Node (retry rules, writes never retried, error mapping, query building, NPR/date formatting). **Not checked:** any React/JSX typing, Tailwind output, ESLint, Vitest suites, `next build`, and how the pages actually look. Run the "First run" steps below and fix whatever surfaces before treating M1 as done.

## First run

```bash
nvm use            # Node 22 (>= 20.9)
corepack enable    # pnpm is pinned via "packageManager"
pnpm install       # creates pnpm-lock.yaml. Commit it.
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

`package.json` uses caret ranges (`next ^16`, `react ^19`, `tailwindcss ^4`, ...) because exact versions could not be looked up. After the first successful install, the lockfile pins them. Record the resolved versions here.

## Develop

```bash
cp .env.example .env.local
pnpm dev                       # http://localhost:3000
```

Against the real Django API: leave `NEXT_PUBLIC_API_MODE` unset and run the backend on `http://localhost:8000`.
Without a backend: set `NEXT_PUBLIC_API_MODE=mock` in `.env.local` to see clearly labelled **fixture** data (a banner is shown; production builds refuse this setting). With neither, sections render their designed error/empty states.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` / `build` / `start` | Next.js |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | ESLint (blocks direct `fetch` outside `src/lib/api/client.ts`) |
| `pnpm test` | Vitest + Testing Library |
| `pnpm format` | Prettier |

## Structure

```text
src/app/                 routes (root layout holds skip link, header, footer)
src/components/ui|layout|sections|states
src/content/             static copy with provenance headers (needs-confirmation notes)
src/lib/api/             client (only fetch caller), endpoints, repositories, types, mock adapter
src/lib/config/env.ts    environment access
src/styles/globals.css   design tokens (navy/red sampled from the logo)
public/brand/            CROPS of the supplied logo (no redraw or recolour)
tests/
```

## Rules this codebase follows

- Django is authoritative for prices, stock, permissions, enrollment and certificate validity.
- All HTTP goes through `src/lib/api`. No URLs or `fetch` in components.
- Mock data lives only in `src/lib/api/adapters/mock`, every record is marked `[Fixture]`.
- No fabricated statistics, partners, testimonials, prices or events. Gaps show honest empty states.
- Money is a decimal string, formatted for display only.

## Implemented (M6, on top of M1-M5)

CSRF header on unsafe requests, login with safe `?next=` redirect, session provider scoped to the account area, guarded `/account` (overview, orders list and detail with price snapshots, student academy: profile, enrolments, batches, attendance), header account link. Account pages are noindex. Registration and password reset are intentionally not built. Not installed, built or tested against the real backend; see Status. In mock mode the only sign-in is `fixture@example.test` / `fixture`.

## Implemented (M5, on top of M1-M4)

Community hub, events and opportunities (URL filters: upcoming/past, Nepal/international, category, format), article list and detail, editorial-integrity treatment (organiser, last checked, official link, report a correction), flagged submission form (pending review), `/events` redirects, sitemap entries. Not installed, built or tested against the real backend; see Status.

## Implemented (M4, on top of M1-M3)

Shop catalogue with URL-driven search, sort, category and pagination; product detail with gallery, specifications and add to cart; cart (IDs and quantities only, header count, fresh prices and stock per line, labelled estimate); guest checkout (cash on delivery, validation, double-submit guard, honest handling of uncertain results); sitemap entries. Not installed, linted, built or tested against the real backend; see Status.

## Implemented (M3, on top of M1 and M2)

Engineering overview, project services (with ways-of-working and authorship wording), R&D and projects (research directions plus an honest empty showcase), event management service page, Software list and product detail (status-aware, external links only if http/https), shared `SoftwareRow`, InquiryForm `types` filter. Homepage software section and sitemap updated. Engineering services are static content until `/services/` is defined (R18).

## Implemented (M2, on top of M1)

About, Academy overview, Programs list (audience filter) and detail, Institutional partnerships, Exhibitions, Contact, policy placeholders (noindex), reusable `InquiryForm` driven by per-type config (accessible validation, server-error mapping, honeypot, never claims success on failure), sitemap including program pages. Inquiry request shape is a frontend PROPOSAL, see `API_CONTRACT.md` §5a.

## Implemented (M1)

Project config, design tokens, fonts, API client/repositories/mock adapter, UI primitives, header with accessible mobile menu, footer, homepage, not-found/error/loading, sitemap, robots, tests for the API client, errors, formatting and primitives.

## Known gaps (M1)

- Nothing has been run yet (see Status).
- Links to routes from later milestones (`/shop`, `/events`, `/events/[slug]`, `/community/*`, `/cart`, `/checkout`, `/account`, `/verify/*`) still 404 until those milestones.
- M3 to M6 have not been installed, linted, built or visually checked yet; see Status.
- Cart icon has no item count (cart arrives in M4).
- No photographs. The hero uses a labelled placeholder.
- Logo is a cropped JPG. A vector / transparent version is needed.
- Credibility strip is not rendered until approved figures arrive via `/site/settings/` (R5).
- No Content-Security-Policy yet.
- Social profile URLs not supplied (only the handle is shown as text).
