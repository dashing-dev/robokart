import Link from "next/link";
import { ArrowIcon } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import type { Article } from "@/lib/api/types/articles";
import { categoryLabel } from "@/lib/community/listing";
import { formatDate } from "@/lib/format/date";

export function ArticleList({ articles }: { articles: Article[] }) {
  return (
    <ul className="border-t-2 border-navy-900 bg-white">
      {articles.map((a) => (
        <li key={a.id} className="border-b border-rule">
          <Link
            href={`/community/articles/${a.slug}`}
            className="group block px-4 py-6 hover:bg-navy-50"
          >
            <span className="label-mono block text-muted">{formatDate(a.published_at)}</span>
            <span className="mt-1 flex items-start justify-between gap-4">
              <span className="font-display text-xl font-bold text-navy-900">{a.title}</span>
              <ArrowIcon className="mt-2 shrink-0 text-navy-900 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
            </span>
            {a.excerpt ? (
              <span className="mt-2 block max-w-[64ch] text-ink">{a.excerpt}</span>
            ) : null}
            <span className="mt-3 flex flex-wrap items-center gap-2">
              <Badge>{categoryLabel(a.category)}</Badge>
              {a.author ? <span className="text-sm text-muted">By {a.author}</span> : null}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
