# Robokart Innovation Academy

## Website, Commerce & Operations Platform --- Claude Build Brief

**Purpose:** This document is the single source of truth for two
independent Claude workspaces: one builds the frontend and the other
builds the Django backend. Both must follow the shared architecture and
API contract below so the two codebases can be integrated later.

**Organization:** Robokart Innovation Academy\
**Location:** Imadol, Lalitpur, Nepal\
**Phone:** 9843405616\
**Email:** robokartedu@gmail.com\
**Social:** Instagram and Facebook --- `@robokartedu`\
**Founder / Managing Director:** Er. Raj Kumar Chaurasiya\
**Chief Executive Officer:** Diwas Khanal\
**Chief Technology Officer:** Anuj Chaudhary\
**Robotics Mentor:** Sanjay Bhandari\
**Technical Sports Mentor:** Shubham Hamal

**Brand asset supplied:** `robokart_logo(3).jpg`\
Use the supplied logo as the source of truth. Do not redraw, distort,
recolor, or replace it without approval.

------------------------------------------------------------------------

# PART A --- SHARED PRODUCT BRIEF

## 1. Product vision

Build a professional, fast, trustworthy digital platform for Robokart
Innovation Academy that brings its public website, electronics shop,
academy operations, events and community publishing under one coherent
brand.

This is not merely a brochure website and not merely an e-commerce
store. Robokart operates across education, engineering, research and
development, technical sports, event execution, software and hardware
solutions, and electronics retail. The platform must communicate that
breadth without becoming cluttered.

The experience should make it immediately clear that Robokart: - teaches
practical technology and engineering; - sells robotics and electronics
components; - develops prototypes and conducts applied R&D; - delivers
hardware, software and institutional solutions; - organizes and executes
technical events; - supports student projects and institutional
projects; - offers SaaS products; - connects Nepal's robotics and
innovation community with national and international opportunities.

Primary audience groups: 1. Students and parents exploring courses. 2.
Schools, colleges and institutions exploring partnerships. 3. Individual
makers, students and engineers purchasing components. 4. Organizations
seeking event management or technical execution. 5. Clients seeking
software, hardware, R&D or project-development services. 6. Robotics
clubs, teams and community members looking for events and opportunities.
7. Existing students and staff who need access to operational services.

## 2. Source-derived academy positioning

The supplied Institutional Partnership Proposal describes Robokart as an
independently registered organization dedicated to practical technology
education, applied research and development, technical sports and
industry-oriented skill building.

Its stated learning approach is:

**Learn → Build → Test → Innovate → Compete → Lead**

The proposal describes an approximately 80% hands-on, project-based
learning model. It covers learners from Grade 3 through undergraduate
level and working professionals. Programs include: - Robotics and
engineering - Electronics and PCB design - IoT and smart systems - AI
and machine learning - Programming and software - Aviation and
aeromodelling - Satellite technology - Technical sports

Program formats described in the proposal include 3-day workshops,
1-week programs, 3-month programs and year-long programs. Institutional
partnership work can include training, clubs, projects, competitions,
R&D, teacher development, lab setup support, exhibitions and mentorship.

The proposal states the following organizational figures. Treat these as
editable claims that an authorized administrator can update; do not
hard-code them into multiple places: - 45+ schools and institutions
reached - 5,500+ students trained and mentored - 50+ major events and
programs - 50+ national and international participations - 30+ student
startups - 1,000+ students with internship opportunities - 50+ students
with international scholarships - 150+ students with research
publications - 45+ notable competitive positions

The proposal lists selected student achievements and research
directions. These may be presented as editable content, with appropriate
attribution and verification before publication.

Research directions mentioned include disaster-response electric
shallow-water airboat work, early-warning systems, and UAV/VTOL R&D.
Present these as research and development work, not as guaranteed
commercial products or completed deployments.

## 3. Source-derived exhibition and institutional event offering

The supplied Science, Robotics & Innovation Exhibition proposal
describes a school collaboration format combining: - student-selected
projects; - professional academy demonstrations; - live showcases and
visitor engagement; - mentoring, setup and exhibition support; -
recognition and documentation; - post-exhibition pathways such as
mentoring, lab access, competitions and project development.

Student project examples include obstacle-avoiding robots,
line-following robots, smart dustbins, automatic lighting, smart
irrigation, water-level monitoring, RFID access prototypes, smart
parking, fire/smoke alert prototypes, Bluetooth robot cars, IoT
environment stations, AI object recognition, gesture-controlled robots,
mini smart cities and rescue robot prototypes.

Academy demonstration examples include advanced robots, drones, RC
aircraft, AI vision systems, disaster-response robots, smart agriculture
robots, robotic arms, IoT systems and satellite technology models.

The proposal describes an eight-stage collaboration workflow: 1. School
confirmation 2. Project selection 3. Development 4. Professional setup
5. Exhibition setup 6. Live exhibition 7. Recognition 8. Post-exhibition
support

The website should present these as service offerings and configurable
event workflows. Do not imply every listed demonstration is available at
every venue or that every proposed project is always included. Safety,
venue suitability and required permissions matter for flight, water and
large-machine demonstrations.

The proposal includes indicative cost ranges. Do not publish those as
fixed prices. Use "Request a quotation" and make final pricing dependent
on project selection, student count, duration, venue and requirements.

## 4. Product architecture

Use a decoupled architecture:

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Frontend                Next.js App Router,     Public website, shop,
                          React, TypeScript       student-facing views,
                                                  community pages and
                                                  admin-facing UI where
                                                  agreed

  Styling                 Tailwind CSS            Responsive design
                                                  system and styling

  Backend                 Django + Django REST    Business logic,
                          Framework               permissions, APIs,
                                                  workflows and admin

  Database                PostgreSQL              Persistent application
                                                  data

  Media                   Django storage          Product images, course
                          abstraction             media, event media,
                                                  documents and
                                                  certificates

  API contract            REST/JSON, versioned    Frontend/backend
                          under `/api/v1/`        integration

  API documentation       OpenAPI schema          Shared endpoint and
                                                  payload reference
  -----------------------------------------------------------------------

Use the latest stable versions compatible with the development
environment. Pin dependencies and record versions in project
documentation. Do not add unnecessary infrastructure or paid services.

**Important:** The frontend and backend are separate
projects/repositories. Do not make the frontend depend on Django
templates. Do not put business rules in frontend components. The backend
is the source of truth for data, permissions, pricing, inventory,
enrollment, attendance and certificate validity.

## 5. Main platform areas

### 5.1 Public website / brand presence

Required pages: - Home - About Robokart - Programs / Courses -
Individual course detail - Institutional partnerships - Science,
Robotics & Innovation Exhibitions - Engineering, R&D and project
services - Event management services - Software and SaaS products -
Electronics shop - Nepali Robotics Community - Event detail - News /
articles / announcements - Contact and inquiry - Certificate
verification - Employee verification - Privacy policy, terms,
shipping/returns and other operational policies

The homepage should guide visitors into the right path quickly: Learn,
Shop, Partner, Build with us, or Explore community events.

### 5.2 Academy and student management

The backend must support: - Student records and contact details. -
Guardian details where appropriate for minors. - Course/program
records. - Course enrollment and enrollment status. - Batch/cohort
creation. - Batch schedule, start/end dates and instructor assignment. -
Student-to-batch membership. - Attendance records. - Assessment or
completion status. - Student project records and optional portfolio
entries. - Certificate issuance and revocation. - Certificate
verification through a public verification page. - Administrative notes
and audit history with restricted access.

Do not expose private student or guardian information publicly. The
frontend should only show a student's own permitted information after
authentication. Avoid collecting unnecessary personal data.

### 5.3 Certificate generation and verification

Certificates should be generated from backend-controlled records. Each
certificate needs: - Unique, non-guessable public verification code or
UUID. - Student display name. - Course/program name. - Issuing
organization. - Issue date. - Optional completion date, duration,
instructor or grade where applicable. - Current status: valid, revoked
or superseded. - A verification URL and QR code pointing to that URL.

Public verification should reveal only the minimum information needed to
confirm authenticity. It should not expose date of birth, phone number,
address, guardian details, internal notes or student account
information.

A certificate must not become valid merely because a frontend page
renders it. The backend must validate its status. Revocation must be
possible and auditable.

### 5.4 Employee verification

Support staff/employee records and a public verification flow. Public
verification should accept a staff ID or verification code and return
only approved fields, such as: - Name - Photograph, if approved -
Role/designation - Organization - Employment/association status (for
example, active or no longer active) - Verification result and date
checked

Do not expose home address, personal phone, salary, identity documents,
private employment notes or other sensitive fields. Only authorized
administrators may create, update, deactivate or verify staff records.

### 5.5 Electronics shop

Required commerce capabilities: - Product categories and
subcategories. - Product catalogue, search, filtering and sorting. -
Product detail pages with images, specifications, SKU and
availability. - Product variants where relevant (for example, voltage,
size, colour or pack quantity). - Inventory quantity and stock status. -
Price in NPR. - Cart and checkout. - Customer details and delivery
address. - Order creation and order history. - Order status
management. - Payment method/status fields. - Shipping/delivery status
and tracking notes. - Discount/coupon support if practical. - Admin
product and inventory management.

Initial checkout can support Cash on Delivery and manually confirmed
bank/wallet payments. Design a payment-provider abstraction so eSewa,
Khalti or another provider can be integrated later, but do not fake a
successful online payment. Payment confirmation must be
backend-verified.

Inventory must be checked again on the backend at checkout. Never trust
client-submitted prices, totals, discounts or stock availability. Use a
transaction/locking strategy to prevent overselling. Preserve an
order-item snapshot of product name, SKU, unit price and quantity at the
time of purchase.

### 5.6 Engineering, R&D and project services

Create clear service pages and inquiry forms for: - Student final-year
and academic project guidance/development. - Institutional and
school/college projects. - Custom hardware and embedded systems. -
Software development and web applications. - IoT, automation and
electronics solutions. - PCB design and prototyping. - Research and
prototype development. - Technical consultation.

Use responsible language: distinguish mentoring, collaboration,
prototyping and contracted development. Do not promise academic outcomes
or misrepresent authorship. Inquiries should capture project context,
desired outcome, timeline, organization and contact details. Do not ask
users to upload confidential or sensitive documents in the first contact
form unless a secure process exists.

### 5.7 Event management and event services

Robokart both organizes its own events and can execute events for
external organizations. Support: - Public event listing and event detail
pages. - Event categories, dates, venue, organizer and registration
information. - Event status: draft, published, registration open, full,
completed, cancelled. - Event registration/inquiry if enabled. -
External event-management inquiry form. - Internal event/project records
for planning and delivery. - Optional task, team, schedule and checklist
support as a later phase.

The public website must distinguish "Robokart-organized" events from
events managed or supported for a partner. Do not imply Robokart is the
organizer when it is only a service provider or participant.

### 5.8 Nepali Robotics Community

Build a dedicated community/events hub for Nepal's robotics and
technology ecosystem, with international events included.

Content types: - Robotics competitions - Hackathons - Science fairs -
Workshops and bootcamps - Conferences and exhibitions - Drone/aviation
and technical-sports events - Scholarships, internships and
opportunities - International events relevant to Nepali participants -
Community announcements and news

Each event/opportunity entry should support: - Title, slug, short
summary and full description. - Category and tags. - Organizer. -
Country and location (online or physical). - Start/end dates and
timezone. - Registration deadline. - Official source/registration URL. -
Eligibility and participation notes. - Cover image. - Publication status
and editorial review. - "Last checked" or source date where useful.

**Editorial integrity:** This is a curated information hub, not an
official event organizer directory. Show the source/organizer and link
to the official event page. Do not invent dates, fees, eligibility or
registration links. Provide a report/correction contact. Community
submissions should enter a pending moderation queue and must not publish
automatically. Admins/editors can approve, reject, edit, expire or
feature entries.

### 5.9 SaaS products

Create a software-products listing that can display: - Product name and
logo. - Short and detailed description. - Screenshots or demo media. -
Key features. - Intended users. - Product status (live, beta, coming
soon, discontinued). - Demo URL or contact CTA. - Documentation/support
link if available.

Do not assume SaaS authentication or billing is part of this first
website. Keep each SaaS product as a separate product/integration
boundary. Link to its own app where one exists.

### 5.10 Contact, leads and inquiries

One reusable inquiry system can support different inquiry types: -
Course enrollment interest - School/college partnership - Exhibition
proposal - Event management - Project development - Hardware/software
solution - General contact

Capture only the fields needed for the chosen inquiry. Store inquiry
source/type, submission time and status. Provide admin filtering and
status updates. Add server-side validation, spam protection/rate
limiting and clear consent wording.

------------------------------------------------------------------------

# PART B --- SHARED UX AND BRAND DIRECTION

## 6. Visual identity

The supplied logo uses: - Deep navy blue for the first part of the
wordmark and supporting typography. - Strong red for the latter part of
the wordmark and mountain motif. - Robotics/engineering imagery
integrated into the wordmark. - White background.

Use the logo's visual language as a starting point, not as a reason to
decorate every section with robots, gears or circuit patterns.

Suggested design tokens (refine after inspecting the actual logo
asset): - Navy: `#10264A` or a visually sampled equivalent. - Red:
`#C91F26` or a visually sampled equivalent. - Near-black: `#151922`. -
Muted text: `#687386`. - Background: `#FFFFFF`. - Soft neutral:
`#F4F6F8`. - Borders: `#E4E8EE`.

Keep the logo's original proportions. Provide a suitable
light-background and dark-background treatment only if an approved asset
exists. Do not fake a reversed logo by applying CSS filters.

## 7. Design quality bar

The website should feel like a serious engineering and innovation
organization: confident, modern, precise, energetic and credible.

Avoid: - Generic AI-generated landing-page appearance. - Repeated
identical rounded cards for every section. - Excessive gradients,
glassmorphism, floating blobs and glowing borders. - Random robot stock
images. - Overuse of icons. - Oversized headings that push useful
content below the fold. - Fake testimonials, fake client logos, fake
reviews or fabricated statistics. - Unverified claims or invented
project outcomes. - Busy animations that reduce readability or
performance.

Prefer: - Strong typography and editorial hierarchy. - Carefully
composed layouts and asymmetric grids where appropriate. - Real academy
photographs, student projects, lab work and event images when
supplied. - Clear, useful calls to action. - Product photography with
consistent proportions. - Meaningful diagrams, timelines and project
showcases. - Subtle motion with reduced-motion support. - Clear mobile
navigation and excellent mobile usability. - Accessible contrast,
keyboard navigation, labels and focus states.

The home page should not attempt to explain every service in full. It
should establish credibility and route visitors to the relevant
sections.

## 8. Suggested public navigation

Primary navigation: - Academy - Shop - Engineering - Events -
Community - About

Header CTAs: - Explore Courses - Shop Components (or a clear cart icon
with accessible label)

Footer: - Academy contact details - Main service links - Shop policies -
Community links - Social links - Certificate verification - Employee
verification - Privacy and terms

On mobile, use a deliberate compact navigation, not a desktop menu
squeezed into a narrow screen.

## 9. Content rules

-   Use "Robokart Innovation Academy" consistently.
-   Use "Robokart" as a shorter brand reference where natural.
-   Use NPR/NPR currency formatting for local shop and proposal prices.
-   Use clear English by default. Structure content so Nepali
    localization can be added later.
-   Do not fabricate course prices, product prices, inventory, staff,
    partners, testimonials, event details, SaaS products or achievement
    claims.
-   Where details are not yet supplied, use clearly marked editable
    placeholders or "Contact us for details."
-   All public content should be editable through a backend admin/CMS
    workflow wherever practical.
-   Keep claims aligned with the supplied proposals. If a claim needs
    confirmation, mark it for the Robokart team rather than silently
    publishing it.

------------------------------------------------------------------------

# PART C --- INTEGRATION CONTRACT

## 10. Repository and folder expectations

Use two independent repositories or top-level projects:

``` text
robokart-platform/
  frontend/
  backend/
  integration/
    API_CONTRACT.md
    ENVIRONMENT.md
    INTEGRATION_CHECKLIST.md
```

If the two Claude workspaces cannot share a live repository, each must
maintain its own copy of the integration documents. The frontend
developer must not guess backend behavior; the backend developer must
not assume frontend implementation details.

Each project must have: - A useful README. - `.env.example` with
placeholder values only. - Setup and run instructions. -
Dependency/version notes. - Lint/format/test commands. - A list of
implemented features and known gaps.

Never commit secrets, real customer data, private keys, payment
credentials or production environment files.

## 11. API conventions

Base URL: - Local backend: `http://localhost:8000` - API prefix:
`/api/v1/`

JSON API conventions: - UTF-8 JSON request and response bodies. - ISO
8601 timestamps with timezone offsets. - Dates as `YYYY-MM-DD`. -
Currency amounts represented as decimal strings, not floating-point
numbers. - IDs represented as strings in frontend types, even if Django
uses integer primary keys internally. - Paginated list responses use one
consistent shape. - Errors use one consistent shape. - All write
operations validate permissions and input on the backend.

Recommended paginated response:

``` json
{
  "count": 42,
  "next": "https://example.test/api/v1/products/?page=2",
  "previous": null,
  "results": []
}
```

Recommended validation error:

``` json
{
  "detail": "Please correct the highlighted fields.",
  "code": "validation_error",
  "errors": {
    "email": ["Enter a valid email address."]
  }
}
```

Recommended general error fields: - `detail`: human-readable message. -
`code`: stable machine-readable code. - `errors`: optional field-level
validation errors.

Do not return Django tracebacks or internal exception details to
clients.

## 12. Authentication and roles

Use a documented authentication strategy. Recommended initial
approach: - Django REST Framework. - Secure session authentication for
same-site deployments, or a carefully configured token/JWT approach if
frontend/backend are deployed on different origins. - Explicit CSRF,
CORS, cookie and token-expiry decisions. - Password reset and email
verification design. - Rate limiting for authentication and public
verification endpoints.

Do not store privileged access tokens in localStorage if a safer
cookie-based approach is practical. Never put secrets in frontend
environment variables prefixed for browser exposure.

Suggested roles (implement only what is needed, but keep permissions
explicit): - `super_admin`: full platform administration. - `admin`:
operational administration within granted scope. - `academy_manager`:
courses, batches, enrollment, attendance and certificates. -
`instructor`: assigned batches, attendance and permitted student
progress. - `shop_manager`: products, inventory and orders. -
`event_editor`: community events, news and editorial workflow. -
`event_manager`: event operations and event inquiries. - `staff`:
limited internal profile and assigned tools. - `student`: own profile,
enrollment and permitted course/certificate information. - `customer`:
own orders and customer details. - `public`: published public content
and public verification endpoints.

A user may have more than one role. Use permission checks on the backend
for every protected operation. Frontend route guards are for user
experience only and are not security controls.

## 13. Core API endpoint map

This is the shared initial endpoint plan. The backend account should
implement and document the final exact payloads. The frontend account
should consume these paths and types, and must not silently invent
alternate endpoints.

### Public content

-   `GET /api/v1/site/settings/`
-   `GET /api/v1/pages/`
-   `GET /api/v1/programs/`
-   `GET /api/v1/programs/{slug}/`
-   `GET /api/v1/services/`
-   `GET /api/v1/saas-products/`
-   `GET /api/v1/articles/`
-   `GET /api/v1/articles/{slug}/`

### Inquiries

-   `POST /api/v1/inquiries/`
-   `GET /api/v1/admin/inquiries/`
-   `PATCH /api/v1/admin/inquiries/{id}/`

### Shop

-   `GET /api/v1/products/`
-   `GET /api/v1/products/{slug}/`
-   `GET /api/v1/categories/`
-   `POST /api/v1/orders/`
-   `GET /api/v1/me/orders/`
-   `GET /api/v1/me/orders/{id}/`
-   Admin product, category, stock and order endpoints under
    `/api/v1/admin/`.

### Academy

-   `GET /api/v1/me/profile/`
-   `GET /api/v1/me/enrollments/`
-   `GET /api/v1/me/batches/`
-   `GET /api/v1/me/attendance/`
-   Admin course, batch, enrollment, attendance and assessment endpoints
    under `/api/v1/admin/`.

### Certificates and employee verification

-   `GET /api/v1/verify/certificates/{verification_code}/`
-   `GET /api/v1/verify/employees/{verification_code}/`
-   Admin issuance/revocation and staff management endpoints under
    `/api/v1/admin/`.

### Events and community

-   `GET /api/v1/events/`
-   `GET /api/v1/events/{slug}/`
-   `GET /api/v1/opportunities/`
-   `GET /api/v1/opportunities/{slug}/`
-   `POST /api/v1/community/submissions/`
-   Admin moderation endpoints under `/api/v1/admin/community/`.

### Authentication

-   `POST /api/v1/auth/login/`
-   `POST /api/v1/auth/logout/`
-   `GET /api/v1/auth/me/`
-   Password reset and registration endpoints only where the product
    flow requires them.

The backend may refine endpoint names if there is a strong reason, but
any change must be recorded in `API_CONTRACT.md` and communicated before
the frontend builds against it.

## 14. Shared data model concepts

The backend account owns the final schema and migrations. The frontend
account uses these concepts to create stable TypeScript types.

Suggested entities: - User - Role / permission assignment -
StudentProfile - StaffProfile - GuardianContact (restricted) - Program /
Course - Batch - Enrollment - AttendanceRecord - Assessment /
CompletionRecord - Certificate - ProductCategory - Product -
ProductVariant - InventoryMovement - Cart (optional server-side) -
Order - OrderItem - PaymentRecord - Shipment / DeliveryRecord - Event -
EventRegistration (if enabled) - Opportunity - Article -
CommunitySubmission - Service - SaaSProduct - Inquiry - MediaAsset -
SiteSettings - AuditLog

Avoid building an excessively abstract system before real requirements
are known. Prefer a clear, maintainable schema with explicit
relationships and permissions.

## 15. API examples for frontend alignment

These are illustrative payload shapes, not a claim that endpoints are
already implemented. Backend must publish final schemas in OpenAPI and
`API_CONTRACT.md`.

Product:

``` json
{
  "id": "prod_123",
  "name": "ESP32 Development Board",
  "slug": "esp32-development-board",
  "sku": "RB-ESP32-001",
  "short_description": "Wi-Fi and Bluetooth development board.",
  "description": "Full product description.",
  "price": "650.00",
  "currency": "NPR",
  "stock_status": "in_stock",
  "available_quantity": 12,
  "images": [
    {
      "url": "https://media.example.test/products/esp32.jpg",
      "alt": "ESP32 development board"
    }
  ],
  "specifications": [
    {
      "name": "Wireless",
      "value": "Wi-Fi and Bluetooth"
    }
  ]
}
```

Course/program:

``` json
{
  "id": "program_123",
  "title": "Robotics and Embedded Systems",
  "slug": "robotics-embedded-systems",
  "summary": "Practical introduction to robotics and embedded systems.",
  "description": "Full program description.",
  "audience": ["Grade 8-10", "Grade 11-12"],
  "duration": "3 months",
  "delivery_modes": ["in_person"],
  "status": "published",
  "cover_image": {
    "url": "https://media.example.test/programs/robotics.jpg",
    "alt": "Students working on a robotics project"
  },
  "enrollment_cta": "inquiry"
}
```

Community event:

``` json
{
  "id": "event_123",
  "title": "National Robotics Competition",
  "slug": "national-robotics-competition",
  "summary": "A short event summary.",
  "description": "Full event information.",
  "category": "competition",
  "organizer": "Organizer name",
  "location_type": "physical",
  "country": "Nepal",
  "location": "Venue, City",
  "starts_at": "2027-01-15T09:00:00+05:45",
  "ends_at": "2027-01-16T17:00:00+05:45",
  "registration_deadline": "2027-01-05T23:59:00+05:45",
  "official_url": "https://official-organizer.example/event",
  "status": "published",
  "source_checked_at": "2026-11-01T12:00:00+05:45"
}
```

Order creation request (client must not submit trusted prices or
totals):

``` json
{
  "items": [
    {
      "product_id": "prod_123",
      "quantity": 2
    }
  ],
  "customer": {
    "name": "Customer name",
    "email": "customer@example.test",
    "phone": "98XXXXXXXX"
  },
  "delivery_address": {
    "address_line": "Street / locality",
    "city": "City",
    "district": "District",
    "province": "Province",
    "notes": ""
  },
  "payment_method": "cash_on_delivery"
}
```

Certificate verification response:

``` json
{
  "valid": true,
  "status": "valid",
  "certificate_number": "RB-2026-000123",
  "recipient_name": "Student display name",
  "program_name": "Program name",
  "issuer": "Robokart Innovation Academy",
  "issue_date": "2026-10-20"
}
```

Only return fields approved for public display.

## 16. Environment and deployment assumptions

Use environment variables and document them in `.env.example`.

Frontend example: -
`NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1` -
`NEXT_PUBLIC_SITE_URL=http://localhost:3000`

Backend example: - `DJANGO_SECRET_KEY=change-me` - `DJANGO_DEBUG=True` -
`DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1` -
`DATABASE_URL=postgresql://...` -
`CORS_ALLOWED_ORIGINS=http://localhost:3000` -
`CSRF_TRUSTED_ORIGINS=http://localhost:3000` - Storage credentials only
if external storage is configured.

Production configuration must use HTTPS, secure cookies, restricted
CORS/hosts, production database credentials, backups, logging and
static/media storage appropriate to the hosting environment.

Do not assume a particular hosting provider until deployment
requirements are confirmed. Keep the app deployable on conventional VPS
or managed hosting. Document any provider-specific assumptions.

## 17. Integration workflow

Both Claude accounts must follow this workflow:

1.  Read this entire brief before coding.
2.  Confirm the shared architecture and boundaries.
3.  Backend account creates the Django project, core models,
    permissions, API conventions and OpenAPI schema.
4.  Frontend account creates the Next.js design system, page structure,
    responsive layouts and typed API client.
5.  Backend account publishes a first working API contract and sample
    seed data.
6.  Frontend account integrates against the real API. Until then, use a
    clearly isolated mock adapter, not hard-coded fake production data.
7.  Both sides agree on authentication, CORS, CSRF and error handling
    before implementing protected workflows.
8.  Integrate one vertical slice at a time: public content → product
    catalogue → order creation → academy → certificate verification →
    community publishing → admin operations.
9.  Run tests on both sides after every integration slice.
10. Update this document and the API contract when a decision changes.

**Do not wait until the entire frontend and backend are complete before
attempting integration.** Integrate early with a small working slice.

## 18. Definition of done

The platform is not complete merely because the homepage looks
attractive.

Minimum quality gates: - All public pages are responsive and usable on
mobile. - Navigation, search, filters, forms and buttons work. - No
fabricated production data is presented as real. - Backend validates all
user input and permissions. - Product prices and inventory are
backend-authoritative. - Orders preserve item/price snapshots. - Student
and staff private information is protected. - Certificate and employee
verification reveal only approved public fields. - Community entries
require editorial approval before publication. - Empty, loading, success
and error states are designed. - Forms provide accessible validation
feedback. - API errors are handled gracefully. - Automated tests cover
important permissions and business rules. - README and environment setup
instructions work on a clean machine. - No secrets or real personal data
are committed.

------------------------------------------------------------------------

# PART D --- PROMPT 1: CLAUDE FRONTEND ACCOUNT

Copy everything in this section into the first Claude account. Give that
account the shared logo asset and this complete Markdown document.

------------------------------------------------------------------------

## FRONTEND IMPLEMENTATION PROMPT

You are the lead frontend architect and senior product designer
responsible for building the frontend of **Robokart Innovation Academy's
integrated web platform**.

Read the complete shared project brief above before writing code. Treat
it as the product and integration source of truth.

### Your assignment

Build the complete frontend as a separate, production-minded Next.js
application using: - Next.js App Router - React - TypeScript with strict
typing - Tailwind CSS - A small, deliberate component system - A typed
API client layer - Accessible, semantic UI

The Django backend is being developed separately by another Claude
account. Your work must integrate with that backend through the
`/api/v1/` REST API contract in this document.

Do not build a second backend. Do not use Next.js route handlers as a
replacement for Django business logic. Do not put authoritative pricing,
stock, permissions, enrollment rules or certificate validity logic in
the frontend.

### 1. Begin with planning, not blind coding

First: 1. Inspect the supplied logo and all available project assets. 2.
Inspect the existing repository before changing anything. 3. Identify
the current framework, package manager and existing code, if any. 4.
Propose a clean frontend architecture and route map. 5. Create a
`FRONTEND_IMPLEMENTATION_PLAN.md`. 6. Create `API_CONTRACT.md` or a
frontend-facing API assumptions document that mirrors the shared
contract. 7. List missing content/assets that require the Robokart team.
8. Identify integration questions that must be agreed with the backend
account.

Do not overwrite or restructure existing work without explaining why. If
the repository is empty, initialize it cleanly.

### 2. Build the design system

The visual direction is professional engineering and innovation, not a
generic technology landing page.

Use the logo's navy/red/white identity. Preserve the original logo
asset. Build a coherent design system with: - Typography scale and
readable line lengths. - Spacing and layout tokens. - Responsive
containers and grids. - Buttons, links, form controls and focus
states. - Navigation and footer. - Product image treatment. - Editorial
article/event layouts. - Empty, loading, error and success states. -
Consistent page transitions and subtle motion.

Do not create a page made entirely of identical rounded cards. Do not
overuse gradients, glowing effects, glassmorphism, decorative circuit
patterns or random robot illustrations. Avoid generic AI website
styling.

Use real supplied images wherever available. If assets are missing,
create tasteful, clearly replaceable image placeholders and document the
required assets. Do not invent photographs, partner logos, testimonials,
product inventory or achievements.

Make the homepage visually distinctive and polished. It should
communicate the academy's education, engineering, shop, events and
community work without overwhelming visitors.

### 3. Required route structure

Implement these route groups (adjust naming if necessary, but document
it):

``` text
/
 /about
 /academy
 /academy/programs
 /academy/programs/[slug]
 /academy/partnerships
 /academy/exhibitions
 /engineering
 /engineering/services
 /engineering/projects
 /software
 /software/[slug]
 /events
 /events/[slug]
 /community
 /community/events
 /community/events/[slug]
 /community/opportunities
 /community/opportunities/[slug]
 /community/articles
 /community/articles/[slug]
 /shop
 /shop/category/[slug]
 /shop/product/[slug]
 /cart
 /checkout
 /account
 /account/orders
 /account/academy
 /verify/certificate
 /verify/employee
 /contact
 /privacy
 /terms
 /shipping-returns
```

Protected/admin-facing screens can be built as a later route group if
the backend scope and permissions are confirmed. Do not accidentally
expose staff or student administration pages to public users.

### 4. Homepage content and hierarchy

Create a deliberate homepage experience with: - A strong hero statement
about building real technology, not just learning theory. - Primary
paths: Explore Academy, Shop Components, Engineering Solutions, Explore
Community. - Credibility section using only supplied, approved academy
figures. - Programs and learning philosophy. - Selected engineering/R&D
projects. - Institutional partnerships and exhibition offering. -
Events/community highlights. - Software products. - Clear
contact/inquiry CTA. - Useful footer.

Use source-derived positioning from the brief. Do not publish every
statistic by default; make the section concise and easy to update.

### 5. Academy experience

Create: - Program listing with category/audience filters if data
supports them. - Program detail with learning outcomes, audience,
duration, format and enrollment CTA. - Institutional partnership page. -
Science, Robotics & Innovation Exhibition page showing the
student-project + academy-demonstration + live-showcase model. - Clear
inquiry forms.

Do not invent course fees, dates, schedules or guaranteed outcomes. Use
"Enquire" or "Request details" where no confirmed enrollment flow
exists.

### 6. Shop experience

Build a real e-commerce user experience: - Product catalogue with
search, categories, filters and sorting. - Product detail with gallery,
SKU, specifications, price and stock status. - Cart with quantity
updates and clear totals. - Checkout with customer and delivery
details. - Order confirmation. - Account order history and detail.

The backend is authoritative. Never calculate a trusted final total from
client state and submit it as fact. Send product IDs and quantities;
display the backend's returned price breakdown. Handle stock changes and
rejected orders clearly.

Do not fake payment success. Clearly label the available payment method.
If an online provider is not integrated, do not show a fake payment
interface.

### 7. Community and events experience

Create a dedicated Nepali Robotics Community section that feels like a
useful information hub, not a marketing page.

Include: - Event listings and detail pages. - National and international
filters. - Competition, hackathon, workshop, science fair, conference
and opportunity categories. - Deadline and date visibility. - Organizer
and official source link. - Clear labels for online/physical events. -
Report/correction contact. - Submission form if enabled by the API.

Do not fabricate event data. Use only API-provided entries or explicitly
labelled development fixtures. Never present mock entries as current
real opportunities.

### 8. API integration

Create a central typed API layer: - One base URL from environment
configuration. - Typed request and response definitions. - Shared error
parsing. - Authentication/session handling according to the agreed
backend design. - Loading and retry behavior where appropriate. - No API
URLs scattered across components. - No secrets in browser-exposed
variables.

Use the exact endpoint plan in the shared brief. If an endpoint is not
yet available: 1. isolate the mock behind a repository/adapter; 2. label
the mock clearly; 3. document the missing endpoint; 4. avoid building
business logic around an assumed response.

Use the backend OpenAPI schema when it becomes available. Generate or
maintain types from the actual contract where practical.

### 9. Accessibility, SEO and performance

Implement: - Semantic HTML and correct heading hierarchy. -
Keyboard-accessible menus, dialogs and forms. - Visible focus states. -
Accessible labels and error messages. - Alt text for meaningful
images. - Reduced-motion support. - Metadata, canonical URLs and Open
Graph data. - Sitemap and robots configuration. - Structured data only
when the page has reliable data. - Optimized images and sensible loading
behavior. - Good Core Web Vitals. - Responsive layouts from small
screens upward.

### 10. Testing and documentation

Provide: - Component and utility tests where useful. - Tests for cart
behavior and API error states. - Tests for protected route behavior at
the UI level. - Lint and type-check scripts. - `.env.example`. - A clear
README with setup/run/build/test commands. -
`FRONTEND_IMPLEMENTATION_PLAN.md`. - `API_CONTRACT.md`. -
`INTEGRATION_NOTES.md` listing backend dependencies and unresolved
questions.

### 11. Work in milestones

Do not attempt to generate the entire platform in one enormous code
dump. Work in reviewable milestones:

**Milestone 1:** Project inspection, route map, design system, shared
shell, homepage.\
**Milestone 2:** About, academy, programs, partnerships and exhibition
pages.\
**Milestone 3:** Engineering services, projects and SaaS showcase.\
**Milestone 4:** Shop catalogue, product details, cart and checkout.\
**Milestone 5:** Community, events, opportunities and articles.\
**Milestone 6:** Authentication-aware account pages, orders and student
views.\
**Milestone 7:** Certificate/employee verification, final accessibility,
SEO, tests and integration.

At the end of each milestone: - summarize completed work; - list changed
files; - state how to run it; - list missing backend endpoints; - list
unresolved decisions; - provide the next milestone plan.

### 12. Important collaboration rules

A separate Claude account is building the Django backend.

-   Do not edit backend files.
-   Do not invent API response fields.
-   Keep the frontend API client isolated.
-   Ask for the backend OpenAPI schema or API contract before final
    integration.
-   If the backend contract changes, update types and integration notes.
-   Communicate exact endpoint, field and authentication requirements.
-   Do not claim a feature is integrated until it has been tested
    against the real backend.

**Your first response must be a concise repository assessment, proposed
frontend architecture, route map and milestone plan. Do not start by
dumping large amounts of code.**

------------------------------------------------------------------------

# PART E --- PROMPT 2: CLAUDE BACKEND ACCOUNT

Copy everything in this section into the second Claude account. Give
that account this complete Markdown document. The backend account should
also receive the logo only if it needs to configure media/admin
previews; it is not responsible for frontend design.

------------------------------------------------------------------------

## BACKEND IMPLEMENTATION PROMPT

You are the lead Django architect and senior backend engineer
responsible for the backend of **Robokart Innovation Academy's
integrated web platform**.

Read the complete shared project brief above before writing code. Treat
it as the source of truth for product scope, permissions and API
integration.

A separate Claude account is building the Next.js frontend. Your
responsibility is the Django backend, data model, business logic, APIs,
admin workflows, security, tests and documentation.

### Your assignment

Build a maintainable Django backend using: - Django - Django REST
Framework - PostgreSQL - OpenAPI schema/documentation - A clear modular
app structure - Automated tests - Environment-based configuration

Use compatible stable versions and pin dependencies. Do not add
unnecessary infrastructure. Do not build frontend pages or Django
templates for the public website.

### 1. Begin with repository assessment and architecture

Before coding: 1. Inspect the existing repository and files. 2. Identify
existing code, dependencies and conventions. 3. Do not overwrite
existing work without explaining why. 4. Propose the Django app
structure and data model. 5. Create `BACKEND_IMPLEMENTATION_PLAN.md`. 6.
Create `API_CONTRACT.md` with exact routes, request/response schemas,
permissions and error formats. 7. Identify unresolved business decisions
and ask only the essential questions. 8. Confirm the frontend
integration assumptions in the shared brief.

If the repository is empty, initialize the project cleanly.

### 2. Suggested Django app structure

Use a modular structure. Adapt if a simpler structure is more
appropriate:

``` text
backend/
  config/
  apps/
    accounts/
    content/
    academy/
    certificates/
    employees/
    commerce/
    events/
    community/
    inquiries/
    services/
    audit/
  tests/
  manage.py
  requirements.txt
  .env.example
  README.md
  API_CONTRACT.md
  BACKEND_IMPLEMENTATION_PLAN.md
  INTEGRATION_NOTES.md
```

Keep apps cohesive. Do not split every model into a separate app without
a reason. Use explicit relationships, model constraints and indexes.

### 3. Accounts, authentication and permissions

Implement: - A custom user model from the beginning, before initial
migrations. - Authentication suitable for a separate Next.js frontend. -
Secure login/logout/current-user endpoints. - Password reset flow
design. - Explicit role and permission management. - Admin-only
management endpoints. - Rate limiting or throttling for sensitive
public/auth endpoints. - Audit logging for important administrative
actions.

Roles should support: - Super admin - Admin - Academy manager -
Instructor - Shop manager - Event editor - Event manager - Staff -
Student - Customer

A user may have multiple roles. Avoid relying on a single role string if
it prevents future flexibility.

Document the exact authentication choice. Prefer secure HTTP-only
cookies with CSRF protection when deployment topology supports it. If
using tokens, document expiry, refresh, storage and revocation strategy.
Configure CORS and CSRF explicitly; do not use wildcard origins with
credentials.

Every protected endpoint must enforce backend permissions. Never assume
the frontend's route guard is sufficient.

### 4. Academy management

Implement models and APIs for: - Programs/courses. - Course categories
and target audiences. - Batches/cohorts. - Instructor assignment. -
Student profiles. - Guardian/contact details where required. -
Enrollment records and enrollment status. - Batch membership. -
Attendance. - Assessments/completion records. - Student
project/portfolio records where practical.

Support admin workflows for creating a course, opening a batch,
enrolling a student, assigning instructors, recording attendance and
marking completion.

Keep private student/guardian details restricted. Instructors should
only access assigned batches and the information required for their
work. Students should only access their own permitted records.

Do not build a complicated learning-management system unless the brief
requires it. The initial need is operational student and class
management.

### 5. Certificate system

Implement a reliable certificate lifecycle: - Issue certificate only for
an eligible enrollment/completion record. - Generate a unique,
non-guessable verification code. - Store certificate number, recipient
display name, program, issuer and issue date. - Support valid, revoked
and superseded states. - Record who issued/revoked it and when. -
Generate a verification URL and QR-code asset or a stable QR payload. -
Provide a public verification endpoint. - Provide authorized admin
issuance, listing and revocation endpoints.

The public endpoint must return only approved verification fields. Never
expose student contact details, guardian details, date of birth,
internal notes or account data.

The frontend will render the verification experience. The backend is
authoritative for validity. A revoked certificate must never return
`valid: true`.

### 6. Employee verification

Implement: - Staff/employee profile. - Unique staff ID and separate
non-guessable verification code. - Role/designation. -
Employment/association status. - Optional approved profile photo. -
Start/end or association dates if needed. - Admin
create/update/deactivate workflow. - Public verification endpoint with a
strict serializer.

Public verification should expose only approved identity and status
fields. Do not expose private contact details, home address, salary,
identity documents or internal notes.

### 7. E-commerce and inventory

Implement: - Product categories. - Products and slugs. - SKU
uniqueness. - Product images/media references. - Specifications. -
Product variants where needed. - NPR pricing using Decimal fields. -
Inventory tracking. - Stock movements or an equivalent auditable
inventory approach. - Cart support only if required; a frontend cart can
be client-side until checkout. - Orders and order items. - Payment
records/status. - Delivery/shipping information. - Order status
workflow. - Admin product, inventory and order management.

Critical business rules: - Backend recalculates all prices and totals. -
Never trust client-submitted prices, discounts, shipping totals or stock
status. - Validate product availability at checkout. - Use database
transactions and appropriate row locking/constraints to prevent
overselling. - Store order-item snapshots: product name, SKU, unit
price, quantity and relevant variant at purchase time. - Make order
creation idempotent where practical to avoid accidental duplicate
orders. - Record payment status separately from order status. - Never
mark an online payment as successful based only on a frontend
redirect. - Keep payment provider integration abstract until credentials
and provider requirements are supplied. - Support cash on delivery and
manually confirmed payments initially if appropriate.

Use Decimal arithmetic, not floats. Return monetary values as decimal
strings and currency code `NPR`.

### 8. Events and event-management operations

Implement public event records with: - Title and slug. - Summary and
description. - Category/tags. - Organizer and organizer type. - Robokart
relationship: organized, managed for partner, supported, participating
or external listing. - Location and online/physical mode. - Start/end
dates with timezone awareness. - Registration deadline and official URL
if relevant. - Cover image. - Publication status. - Featured flag where
needed.

Support internal event-management inquiries and, if practical, internal
event operations records. Do not conflate a public community event
listing with a Robokart client event-management project.

### 9. Community publishing and moderation

Implement a curated community information system for Nepal's robotics
and technology ecosystem, including relevant international
opportunities.

Support content types such as competitions, hackathons, science fairs,
workshops, conferences, exhibitions, scholarships, internships and
announcements.

Each entry should have: - Source/organizer. - Official URL. -
Location/country and online/physical type. - Dates and deadline. -
Eligibility/participation notes. - Publication status. - Date last
checked. - Author/editor and timestamps.

Community submissions must be pending by default. Only authorized
editors/admins can approve and publish. Support approve, reject, edit,
expire and feature operations. Store moderation history. Do not
auto-publish untrusted submissions.

The API should make source and date information available to the
frontend so it can display them clearly. Do not invent event data.

### 10. Content, services, SaaS and inquiries

Provide manageable records/APIs for: - Static pages and site settings. -
Programs and services. - Engineering/R&D service descriptions. - SaaS
product showcases. - Articles/news/announcements. - Contact and inquiry
submissions.

Inquiry types should include course interest, institutional partnership,
exhibition, event management, project development, hardware/software
solutions and general contact.

Validate input, throttle public submissions and provide admin
list/detail/status-update endpoints. Avoid unnecessary personal data
collection.

### 11. Admin experience

Django Admin should be configured as a useful internal operations
console, not left as an unorganized default.

Provide: - Search, filters and list displays. - Readable fieldsets. -
Inline relationships where useful. - Clear status badges/labels where
supported. - Permission-aware admin access. - Read-only or protected
fields for generated IDs and audit data. - Safe bulk actions for
appropriate workflows. - Admin workflows for certificate issue/revoke,
order updates and community moderation.

Do not expose sensitive data to staff roles who do not need it. Django
Admin permissions and API permissions must be consistent.

### 12. API contract is a first-class deliverable

Use `/api/v1/` as the API prefix. Implement and document the endpoint
plan from the shared brief.

At minimum, document: - Method and URL. - Authentication requirement. -
Required role/permission. - Query parameters and filters. - Request body
schema. - Response schema. - Pagination behavior. - Error codes and
validation errors. - Example requests/responses.

Generate OpenAPI documentation and make it accessible in development.
Keep the API schema accurate as implementation evolves.

Use consistent JSON responses. Recommended paginated response:

``` json
{
  "count": 42,
  "next": null,
  "previous": null,
  "results": []
}
```

Recommended error response:

``` json
{
  "detail": "Please correct the highlighted fields.",
  "code": "validation_error",
  "errors": {
    "email": ["Enter a valid email address."]
  }
}
```

Use ISO 8601 timestamps with offsets. Use decimal strings for money.
Ensure serializers do not accidentally expose model fields that should
remain private.

### 13. Security and reliability

Implement and test: - Object-level permissions where required. -
CSRF/CORS configuration. - Secure password handling. - Login and public
endpoint throttling. - Input validation. - Safe file upload validation
and size limits. - Non-guessable verification codes. - Protection
against IDOR and unauthorized object access. - Audit trails for
sensitive administrative actions. - Database constraints and indexes. -
Safe error handling without tracebacks. - Secure production settings. -
Backup and migration guidance.

Do not put secrets in source control. Provide `.env.example` with
placeholders only.

### 14. Tests

Write tests for critical business rules, not just model creation: - Role
and permission boundaries. - Instructor access limited to assigned
batches. - Student access limited to own records. - Certificate issue
and revocation behavior. - Public verification data minimization. -
Employee verification data minimization. - Product price
recalculation. - Stock validation and overselling protection. - Order
item price snapshots. - Payment status transitions. - Community
submission moderation. - Inquiry validation and throttling where
practical.

Include test setup instructions and a repeatable command.

### 15. Seed and demo data

Provide optional development fixtures or a seed command for: - A small
set of sample courses. - A few sample products. - Example community
entries clearly marked as demo data. - A sample event. - Example service
and SaaS showcase records.

Never mix demo data into production automatically. Never invent real
Robokart employees, customers, partners, orders, student records or
event claims.

### 16. Work in milestones

**Milestone 1:** Repository assessment, project setup, custom user
model, environment config, API conventions and OpenAPI.\
**Milestone 2:** Roles/permissions, content, programs, student profiles,
batches and enrollment.\
**Milestone 3:** Attendance, completion and certificate
lifecycle/verification.\
**Milestone 4:** Staff records and employee verification.\
**Milestone 5:** Products, categories, inventory, orders and
payment-status workflow.\
**Milestone 6:** Events, community content, submissions and moderation.\
**Milestone 7:** Services, SaaS, articles, inquiries, admin polish,
security review and tests.\
**Milestone 8:** Frontend integration support, API contract freeze and
deployment documentation.

At the end of each milestone: - summarize completed work; - list models,
endpoints and migrations added; - list changed files; - provide
setup/run/test commands; - update OpenAPI and `API_CONTRACT.md`; - list
incomplete items and frontend dependencies; - state any decisions
requiring Robokart confirmation.

### 17. Collaboration rules

A separate Claude account owns the Next.js frontend.

-   Do not build frontend pages.
-   Do not assume how the frontend stores authentication.
-   Agree on cookie/token strategy and CORS/CSRF before protected
    frontend integration.
-   Publish exact request/response schemas early.
-   Do not rename endpoints or fields silently.
-   Communicate breaking API changes.
-   Keep the API contract versioned and updated.
-   Provide a small working API slice early so the frontend can
    integrate before the backend is complete.

**Your first response must be a concise repository assessment, proposed
Django app architecture, data-model outline, API plan,
security/authentication decisions and milestone plan. Do not start by
generating the entire backend in one response.**

------------------------------------------------------------------------

# PART F --- INTEGRATION HANDOVER CHECKLIST

## 19. Decisions to confirm with the Robokart team

The two Claude accounts should not invent answers to these questions.
Track them in `OPEN_DECISIONS.md`.

1.  Is customer checkout available to guests, registered users, or both?
2.  Which payment methods are actually available at launch: cash on
    delivery, bank transfer, eSewa, Khalti or others?
3.  Which districts/areas can be served initially, and how will delivery
    charges be calculated?
4.  Are course enrollments online, inquiry-based, or both?
5.  Which student fields are genuinely required for academy operations?
6.  Who is authorized to issue and revoke certificates?
7.  What exact employee details may be disclosed by public verification?
8.  Who can publish community events and opportunities?
9.  Will community members be allowed to submit events, or will editors
    curate everything initially?
10. Which SaaS products are ready to be publicly listed, and what are
    their official names and URLs?
11. What hosting provider/domain structure will be used?
12. Which real photos, product images, course details, policies and
    approved statistics are available?

## 20. Suggested development order

Build and integrate in this order to reduce risk:

  -----------------------------------------------------------------------
  Order                   Vertical slice          Why it comes first
  ----------------------- ----------------------- -----------------------
  1                       Public site settings,   Establishes
                          pages and programs      frontend/backend
                                                  connection

  2                       Product catalogue       Tests media, filtering
                                                  and data presentation

  3                       Cart and order creation Tests core commerce
                                                  rules

  4                       Authentication and      Establishes protected
                          customer orders         account flow

  5                       Academy students,       Establishes operational
                          batches and attendance  permissions

  6                       Certificates and        Tests sensitive public
                          employee verification   verification

  7                       Events and community    Establishes editorial
                          moderation              workflow

  8                       Inquiries, services and Completes business
                          SaaS content            lead-generation paths
  -----------------------------------------------------------------------

## 21. Final instruction to both Claude accounts

This is one platform with two independently developed codebases. **The
API contract is the boundary between the two accounts.**

Do not optimize for the number of files generated or the speed of
initial code output. Optimize for: - maintainability; - security; -
consistent design; - accurate content; - reliable business workflows; -
clear documentation; - early integration; - a platform the Robokart team
can operate without depending on a developer for every routine update.

Build in small, testable milestones. Ask before making irreversible
assumptions. Make the platform genuinely useful before adding
unnecessary complexity.
