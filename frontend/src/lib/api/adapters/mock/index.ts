/**
 * DEVELOPMENT FIXTURES ONLY.
 *
 * Active only when NEXT_PUBLIC_API_MODE=mock (a production build refuses that setting, see
 * next.config.ts). Every record is prefixed "[Fixture]" and carries `__fixture: true`.
 * This is placeholder data to exercise UI states. It is NOT real Robokart content, and must never
 * be presented as a real program, event or product.
 *
 * Only reached through dynamic import from repositories so it is not bundled for real-API builds.
 */
import type { Paginated } from "../../types/common";
import type { MyAttendance, MyBatch, MyEnrollment, MyOrder, MyProfile } from "../../types/account";
import type { AuthUser, LoginRequest } from "../../types/auth";
import type { Article } from "../../types/articles";
import type { CommunitySubmissionReceipt } from "../../types/community";
import type { CommunityEvent } from "../../types/events";
import type { Opportunity } from "../../types/opportunities";
import type { InquiryReceipt } from "../../types/inquiries";
import type { OrderReceipt } from "../../types/orders";
import type { Category, Product } from "../../types/products";
import type { Program } from "../../types/programs";
import type { ProductQuery } from "../../repositories/products";
import type { SaasProduct } from "../../types/saas";
import type { SiteSettings } from "../../types/site";
import { ApiError } from "../../errors";

type Fixture<T> = T & { __fixture: true };

const programs: Fixture<Program>[] = [
  {
    __fixture: true,
    id: "fixture_program_1",
    title: "[Fixture] Robotics and Embedded Systems",
    slug: "fixture-robotics-embedded-systems",
    summary: "Placeholder program used to preview the programs list layout.",
    description: "Placeholder description. Not a real Robokart program.",
    audience: ["Fixture audience A"],
    duration: "Fixture duration",
    delivery_modes: ["in_person"],
    status: "published",
    cover_image: null,
    enrollment_cta: "inquiry",
  },
  {
    __fixture: true,
    id: "fixture_program_2",
    title: "[Fixture] Electronics and PCB Design",
    slug: "fixture-electronics-pcb-design",
    summary: "Second placeholder program for list rendering.",
    description: "Placeholder description. Not a real Robokart program.",
    audience: ["Fixture audience B"],
    duration: "Fixture duration",
    delivery_modes: ["in_person"],
    status: "published",
    cover_image: null,
    enrollment_cta: "inquiry",
  },
];

const events: Fixture<CommunityEvent>[] = [
  {
    __fixture: true,
    id: "fixture_event_1",
    title: "[Fixture] Example Robotics Competition",
    slug: "fixture-example-robotics-competition",
    summary: "Placeholder event. Dates, venue and organizer are not real.",
    description: "Placeholder description.",
    category: "competition",
    organizer: "Fixture Organizer",
    location_type: "physical",
    country: "Nepal",
    location: "Fixture venue",
    starts_at: "2027-01-15T09:00:00+05:45",
    ends_at: "2027-01-16T17:00:00+05:45",
    registration_deadline: "2027-01-05T23:59:00+05:45",
    official_url: null,
    status: "published",
    source_checked_at: null,
  },
];

const saas: Fixture<SaasProduct>[] = [
  {
    __fixture: true,
    id: "fixture_saas_1",
    name: "[Fixture] Example Software Product",
    slug: "fixture-example-software-product",
    short_description: "Placeholder software product for layout preview.",
    status: "coming_soon",
    logo: null,
    demo_url: null,
  },
];

function page<T>(results: T[]): Paginated<T> {
  return { count: results.length, next: null, previous: null, results };
}

export async function mockPrograms(): Promise<Paginated<Program>> {
  return page(programs);
}

export async function mockProgram(slug: string): Promise<Program> {
  const found = programs.find((p) => p.slug === slug);
  if (!found) {
    throw new ApiError({ status: 404, code: "not_found", detail: "Not found." });
  }
  return found;
}

export async function mockEvents(): Promise<Paginated<CommunityEvent>> {
  return page(events);
}

export async function mockEvent(slug: string): Promise<CommunityEvent> {
  const found = events.find((e) => e.slug === slug);
  if (!found) throw new ApiError({ status: 404, code: "not_found", detail: "Not found." });
  return found;
}

const opportunities: Fixture<Opportunity>[] = [
  {
    __fixture: true,
    id: "fixture_opportunity_1",
    title: "[Fixture] Example International Scholarship",
    slug: "fixture-example-international-scholarship",
    summary: "Placeholder opportunity. Nothing here is real.",
    description: "Placeholder description.",
    category: "scholarship",
    organizer: "Fixture Organizer",
    location_type: "physical",
    country: "Japan",
    location: "Fixture city",
    deadline: "2027-03-01T23:59:00+05:45",
    starts_at: null,
    ends_at: null,
    eligibility: "Placeholder eligibility note.",
    official_url: null,
    status: "published",
    source_checked_at: null,
  },
];

const articles: Fixture<Article>[] = [
  {
    __fixture: true,
    id: "fixture_article_1",
    title: "[Fixture] Example Announcement",
    slug: "fixture-example-announcement",
    excerpt: "Placeholder article used to preview the article layout.",
    body: "Placeholder paragraph one.\n\nPlaceholder paragraph two.",
    category: "announcement",
    author: "Fixture Author",
    published_at: "2026-10-01T10:00:00+05:45",
    updated_at: null,
    cover_image: null,
  },
];

export async function mockOpportunities(): Promise<Paginated<Opportunity>> {
  return page(opportunities);
}

export async function mockOpportunity(slug: string): Promise<Opportunity> {
  const found = opportunities.find((o) => o.slug === slug);
  if (!found) throw new ApiError({ status: 404, code: "not_found", detail: "Not found." });
  return found;
}

export async function mockArticles(): Promise<Paginated<Article>> {
  return page(articles);
}

export async function mockArticle(slug: string): Promise<Article> {
  const found = articles.find((a) => a.slug === slug);
  if (!found) throw new ApiError({ status: 404, code: "not_found", detail: "Not found." });
  return found;
}

/** Pretends to accept a submission. Nothing is sent anywhere. Development only. */
export async function mockSubmitCommunityEntry(): Promise<CommunitySubmissionReceipt> {
  return { __fixture: true };
}

export async function mockSaasProducts(): Promise<Paginated<SaasProduct>> {
  return page(saas);
}

export async function mockSiteSettings(): Promise<SiteSettings> {
  return {};
}

/** Pretends to accept an enquiry. Nothing is sent anywhere. Development only. */
export async function mockSubmitInquiry(): Promise<InquiryReceipt> {
  return { __fixture: true };
}

// --- Shop fixtures (development only) ---------------------------------------------------------
type ProductFixture = Fixture<Product> & { __category: string };

const categories: Fixture<Category>[] = [
  { __fixture: true, id: "fixture_cat_1", name: "[Fixture] Boards", slug: "fixture-boards" },
  { __fixture: true, id: "fixture_cat_2", name: "[Fixture] Sensors", slug: "fixture-sensors" },
];

const products: ProductFixture[] = [
  {
    __fixture: true,
    __category: "fixture-boards",
    id: "fixture_prod_1",
    name: "[Fixture] Development Board A",
    slug: "fixture-development-board-a",
    sku: "FIXTURE-001",
    short_description: "Placeholder product for layout preview. Not a real item.",
    description: "Placeholder description.\n\nNot a real Robokart product or price.",
    price: "650.00",
    currency: "NPR",
    stock_status: "in_stock",
    available_quantity: 12,
    images: [],
    specifications: [{ name: "Fixture spec", value: "Fixture value" }],
  },
  {
    __fixture: true,
    __category: "fixture-sensors",
    id: "fixture_prod_2",
    name: "[Fixture] Sensor Module B",
    slug: "fixture-sensor-module-b",
    sku: "FIXTURE-002",
    short_description: "Placeholder low-stock product.",
    description: "Placeholder description.",
    price: "120.50",
    currency: "NPR",
    stock_status: "low_stock",
    available_quantity: 3,
    images: [],
    specifications: [],
  },
  {
    __fixture: true,
    __category: "fixture-boards",
    id: "fixture_prod_3",
    name: "[Fixture] Motor Driver C",
    slug: "fixture-motor-driver-c",
    sku: "FIXTURE-003",
    short_description: "Placeholder out-of-stock product.",
    description: "Placeholder description.",
    price: "1999.99",
    currency: "NPR",
    stock_status: "out_of_stock",
    available_quantity: 0,
    images: [],
    specifications: [],
  },
];

const PAGE_SIZE = 2; // small on purpose, so pagination is visible in development

export async function mockCategories(): Promise<Category[]> {
  return categories;
}

export async function mockProducts(query: ProductQuery): Promise<Paginated<Product>> {
  let list = products.slice();
  if (query.q) {
    const needle = query.q.toLowerCase();
    list = list.filter(
      (p) => p.name.toLowerCase().includes(needle) || p.sku.toLowerCase().includes(needle),
    );
  }
  if (query.category) list = list.filter((p) => p.__category === query.category);
  if (query.sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  if (query.sort === "price_asc") list.sort((a, b) => Number(a.price) - Number(b.price));
  if (query.sort === "price_desc") list.sort((a, b) => Number(b.price) - Number(a.price));
  const page = query.page && query.page > 0 ? query.page : 1;
  const slice = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return {
    count: list.length,
    next: page * PAGE_SIZE < list.length ? "fixture-next" : null,
    previous: page > 1 ? "fixture-previous" : null,
    results: slice,
  };
}

export async function mockProductBySlug(slug: string): Promise<Product> {
  const found = products.find((p) => p.slug === slug);
  if (!found) throw new ApiError({ status: 404, code: "not_found", detail: "Not found." });
  return found;
}

/** Pretends to accept an order. Nothing is placed. Development only. */
export async function mockSubmitOrder(): Promise<OrderReceipt> {
  return { __fixture: true, order_number: "FIXTURE-0000" };
}

// --- Auth and account fixtures (development only) ---------------------------------------------
// The only accepted sign-in is fixture@example.test / fixture. "Signed in" lives in sessionStorage.
const SESSION_KEY = "robokart.mock.session";
const fixtureUser: Fixture<AuthUser> = {
  __fixture: true,
  id: "fixture_user_1",
  email: "fixture@example.test",
  display_name: "[Fixture] Sample User",
  roles: ["student", "customer"],
  permissions: [],
  email_verified: true,
};

function signedIn(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export async function mockLogin(request: LoginRequest): Promise<AuthUser> {
  if (request.email !== fixtureUser.email || request.password !== "fixture") {
    throw new ApiError({
      status: 400,
      code: "invalid_credentials",
      detail: "Invalid credentials.",
    });
  }
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // ignore
  }
  return fixtureUser;
}

export async function mockLogout(): Promise<void> {
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export async function mockMe(): Promise<AuthUser> {
  if (!signedIn())
    throw new ApiError({ status: 401, code: "not_authenticated", detail: "Sign in." });
  return fixtureUser;
}

function requireSession() {
  if (!signedIn())
    throw new ApiError({ status: 401, code: "not_authenticated", detail: "Sign in." });
}

const myOrders: Fixture<MyOrder>[] = [
  {
    __fixture: true,
    id: "fixture_order_1",
    order_number: "FIXTURE-0001",
    status: "processing",
    payment_status: "pending",
    created_at: "2026-10-20T11:00:00+05:45",
    total: "1300.00",
    currency: "NPR",
    items: [
      {
        product_name: "[Fixture] Example Component",
        quantity: 2,
        unit_price: "650.00",
        line_total: "1300.00",
      },
    ],
  },
];

export async function mockMyOrders(): Promise<Paginated<MyOrder>> {
  requireSession();
  return page(myOrders);
}

export async function mockMyOrder(id: string): Promise<MyOrder> {
  requireSession();
  const found = myOrders.find((o) => o.id === id);
  if (!found) throw new ApiError({ status: 404, code: "not_found", detail: "Not found." });
  return found;
}

export async function mockMyProfile(): Promise<MyProfile> {
  requireSession();
  return { display_name: fixtureUser.display_name, email: fixtureUser.email };
}

export async function mockMyEnrollments(): Promise<Paginated<MyEnrollment>> {
  requireSession();
  return page<MyEnrollment>([
    {
      id: "fixture_enr_1",
      program_title: "[Fixture] Robotics and Embedded Systems",
      status: "active",
      enrolled_at: "2026-09-01T10:00:00+05:45",
    },
  ]);
}

export async function mockMyBatches(): Promise<Paginated<MyBatch>> {
  requireSession();
  return page<MyBatch>([
    {
      id: "fixture_batch_1",
      name: "[Fixture] Batch A",
      program_title: "[Fixture] Robotics and Embedded Systems",
      starts_on: "2026-09-05",
      ends_on: "2026-12-05",
      schedule: "Saturdays, placeholder time",
      instructor: null,
    },
  ]);
}

export async function mockMyAttendance(): Promise<Paginated<MyAttendance>> {
  requireSession();
  return page<MyAttendance>([
    { id: "fixture_att_1", batch_name: "[Fixture] Batch A", date: "2026-09-05", status: "present" },
  ]);
}
