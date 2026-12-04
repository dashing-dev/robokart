import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import type { Article } from "../types/articles";
import type { Paginated } from "../types/common";
import { isMockMode } from "@/lib/config/env";

export function listArticles(page = 1): Promise<Result<Paginated<Article>>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockArticles()));
  }
  return settle(
    apiRequest<Paginated<Article>>(endpoints.articles, {
      query: page > 1 ? { page: String(page) } : undefined,
      revalidate: 300,
      tags: ["articles"],
    }),
  );
}

export function getArticle(slug: string): Promise<Result<Article>> {
  if (isMockMode) {
    return settle(import("../adapters/mock").then((m) => m.mockArticle(slug)));
  }
  return settle(
    apiRequest<Article>(endpoints.article(slug), { revalidate: 300, tags: ["articles"] }),
  );
}
