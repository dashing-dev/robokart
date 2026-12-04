import type { MediaImage } from "./common";

// UNVERIFIED (API_CONTRACT R20): the brief lists `GET /articles/` and `/articles/{slug}/` but
// gives no payload. Frontend proposal; `body` format (plain text vs HTML/Markdown) is unknown, so
// it is rendered as plain-text paragraphs and never as HTML.
export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category: string; // e.g. news | announcement | article (values unconfirmed)
  author: string;
  published_at: string; // ISO 8601
  updated_at: string | null;
  cover_image: MediaImage | null;
}
