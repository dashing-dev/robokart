import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommunityTabs } from "@/components/community/CommunityTabs";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProductImage } from "@/components/shop/ProductImage";
import { ErrorState } from "@/components/states/ErrorState";
import { Container } from "@/components/ui/Container";
import { getArticle } from "@/lib/api/repositories/articles";
import { categoryLabel } from "@/lib/community/listing";
import { formatDate } from "@/lib/format/date";
import { isValidSlug } from "@/lib/shop/query";

export const revalidate = 300;
type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidSlug(slug)) return { title: "Article" };
  const result = await getArticle(slug);
  if (!result.ok) return { title: "Article" };
  return {
    title: result.data.title,
    description: result.data.excerpt,
    alternates: { canonical: `/community/articles/${slug}` },
  };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const result = await getArticle(slug);
  if (!result.ok && result.error.isNotFound) notFound();
  if (!result.ok) {
    return (
      <Container className="py-16">
        <ErrorState title="We couldn't load this article right now." />
      </Container>
    );
  }
  const a = result.data;
  // Body format is unspecified (R20): plain-text paragraphs, never injected as HTML.
  const paragraphs = a.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: "Community", href: "/community" },
          { label: "News and articles", href: "/community/articles" },
          { label: a.title },
        ]}
        eyebrow={categoryLabel(a.category)}
        title={a.title}
      >
        <p className="text-base">
          {formatDate(a.published_at)}
          {a.author ? ` · By ${a.author}` : ""}
          {a.updated_at ? ` · Updated ${formatDate(a.updated_at)}` : ""}
        </p>
      </PageHeader>
      <CommunityTabs current="articles" />
      <article className="bg-white py-10 lg:py-14">
        <Container className="max-w-3xl">
          {a.cover_image ? (
            <div className="mb-8 border border-rule">
              <ProductImage image={a.cover_image} ratio="aspect-[16/9]" priority />
            </div>
          ) : null}
          <div className="prose-measure space-y-4 text-ink">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </Container>
      </article>
    </>
  );
}
