import type { Metadata } from "next";
import { ArticleList } from "@/components/community/ArticleList";
import { CommunityTabs } from "@/components/community/CommunityTabs";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { listArticles } from "@/lib/api/repositories/articles";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "News and articles",
  description: "News, announcements and articles from Robokart Innovation Academy.",
  alternates: { canonical: "/community/articles" },
};

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = (await searchParams).page;
  const parsed = Number.parseInt(Array.isArray(raw) ? (raw[0] ?? "") : (raw ?? ""), 10);
  const page = Number.isFinite(parsed) && parsed >= 1 && parsed <= 1000 ? parsed : 1;
  const result = await listArticles(page);
  const href = (p: number) => (p > 1 ? `/community/articles?page=${p}` : "/community/articles");

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Community", href: "/community" }, { label: "News and articles" }]}
        eyebrow="Nepali Robotics Community"
        title="News and articles."
      />
      <CommunityTabs current="articles" />
      <section aria-label="Articles" className="bg-white py-10 lg:py-14">
        <Container>
          {!result.ok ? (
            <ErrorState title="We couldn't load articles right now." />
          ) : result.data.results.length === 0 ? (
            <EmptyState title="No articles have been published yet.">
              Please check back soon.
            </EmptyState>
          ) : (
            <>
              <ArticleList articles={result.data.results} />
              {result.data.previous !== null || result.data.next !== null ? (
                <nav aria-label="Pagination" className="mt-8 flex items-center justify-between">
                  {result.data.previous !== null ? (
                    <Button href={href(page - 1)} variant="secondary" rel="prev">
                      Previous
                    </Button>
                  ) : (
                    <span />
                  )}
                  <span className="label-mono text-muted">Page {page}</span>
                  {result.data.next !== null ? (
                    <Button href={href(page + 1)} variant="secondary" rel="next" arrow>
                      Next
                    </Button>
                  ) : (
                    <span />
                  )}
                </nav>
              ) : null}
            </>
          )}
        </Container>
      </section>
    </>
  );
}
