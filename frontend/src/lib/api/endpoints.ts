/**
 * Every API path in one place (relative to the /api/v1 base URL).
 * Source: shared brief Part C §13. Do not add paths that are not in API_CONTRACT.md.
 * Trailing slashes are intentional (Django APPEND_SLASH).
 */
const seg = (value: string) => encodeURIComponent(value);

export const endpoints = {
  // Public content
  siteSettings: "/site/settings/",
  pages: "/pages/",
  programs: "/programs/",
  program: (slug: string) => `/programs/${seg(slug)}/`,
  services: "/services/",
  saasProducts: "/saas-products/",
  articles: "/articles/",
  article: (slug: string) => `/articles/${seg(slug)}/`,

  // Inquiries
  inquiries: "/inquiries/",

  // Shop
  products: "/products/",
  product: (slug: string) => `/products/${seg(slug)}/`,
  categories: "/categories/",
  orders: "/orders/",
  myOrders: "/me/orders/",
  myOrder: (id: string) => `/me/orders/${seg(id)}/`,

  // Academy (authenticated)
  myProfile: "/me/profile/",
  myEnrollments: "/me/enrollments/",
  myBatches: "/me/batches/",
  myAttendance: "/me/attendance/",

  // Verification (public)
  verifyCertificate: (code: string) => `/verify/certificates/${seg(code)}/`,
  verifyEmployee: (code: string) => `/verify/employees/${seg(code)}/`,

  // Events and community
  events: "/events/",
  event: (slug: string) => `/events/${seg(slug)}/`,
  opportunities: "/opportunities/",
  opportunity: (slug: string) => `/opportunities/${seg(slug)}/`,
  communitySubmissions: "/community/submissions/",

  // Auth
  authLogin: "/auth/login/",
  authLogout: "/auth/logout/",
  authMe: "/auth/me/",
} as const;
