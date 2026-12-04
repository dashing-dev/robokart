import type { MetadataRoute } from "next";
import { listPrograms } from "@/lib/api/repositories/programs";
import { categoriesFrom, listCategories, listProducts } from "@/lib/api/repositories/products";
import { listArticles } from "@/lib/api/repositories/articles";
import { listAllEvents } from "@/lib/api/repositories/events";
import { listAllOpportunities } from "@/lib/api/repositories/opportunities";
import { listSaasProducts } from "@/lib/api/repositories/saas";
import { SITE_URL } from "@/lib/config/env";

/**
 * Only routes that exist are listed. Add each route here as its milestone lands.
 * Policy pages are noindex until real text exists, so they are not listed.
 */
const BUILT_ROUTES = [
  "/",
  "/about",
  "/academy",
  "/academy/programs",
  "/academy/partnerships",
  "/academy/exhibitions",
  "/contact",
  "/engineering",
  "/engineering/services",
  "/engineering/projects",
  "/events/management",
  "/software",
  "/shop",
  "/community",
  "/community/events",
  "/community/opportunities",
  "/community/articles",
];

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = BUILT_ROUTES.map((path) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));

  // Dynamic program pages come from the API. If the API is unavailable, skip them rather than fail.
  const programs = await listPrograms();
  if (programs.ok) {
    for (const program of programs.data.results) {
      entries.push({
        url: `${SITE_URL}/academy/programs/${program.slug}`,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }

  const software = await listSaasProducts();
  if (software.ok) {
    for (const product of software.data.results) {
      entries.push({
        url: `${SITE_URL}/software/${product.slug}`,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }

  // Shop: first page of products and all categories. Skipped silently if the API is unavailable.
  const categories = await listCategories();
  if (categories.ok) {
    for (const category of categoriesFrom(categories.data)) {
      entries.push({
        url: `${SITE_URL}/shop/category/${category.slug}`,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }
  const products = await listProducts();
  if (products.ok) {
    for (const product of products.data.results) {
      entries.push({
        url: `${SITE_URL}/shop/product/${product.slug}`,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }

  // Community: entries come from the API; skipped silently if it is unavailable.
  const [events, opportunities, articles] = await Promise.all([
    listAllEvents(),
    listAllOpportunities(),
    listArticles(1),
  ]);
  const add = (path: string) =>
    entries.push({ url: `${SITE_URL}${path}`, changeFrequency: "weekly", priority: 0.5 });
  if (events.ok) for (const e of events.data.items) add(`/community/events/${e.slug}`);
  if (opportunities.ok) {
    for (const o of opportunities.data.items) add(`/community/opportunities/${o.slug}`);
  }
  if (articles.ok) for (const a of articles.data.results) add(`/community/articles/${a.slug}`);
  return entries;
}
