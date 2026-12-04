import type { Metadata } from "next";
import Link from "next/link";
import { ArticleList } from "@/components/community/ArticleList";
import { CommunityTabs } from "@/components/community/CommunityTabs";
import { ListingList } from "@/components/community/ListingList";
import { ReportCorrection } from "@/components/community/ReportCorrection";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { listArticles } from "@/lib/api/repositories/articles";
import { listAllEvents } from "@/lib/api/repositories/events";
import { listAllOpportunities } from "@/lib/api/repositories/opportunities";
import { filterListings, parseCommunityParams } from "@/lib/community/filter";
import { fromEvent, fromOpportunity, type Listing } from "@/lib/community/listing";
import { COMMUNITY_SUBMISSIONS_ENABLED } from "@/lib/config/env";
import type { Result } from "@/lib/api/result";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Nepali Robotics Community",
  description:
    "A curated hub of robotics events, opportunities and news for Nepal, with links to official sources.",
  alternates: { canonical: "/community" },
};

function Block({
  title,
  href,
  hrefLabel,
  children,
}: {
  title: string;
  href: string;
  hrefLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl font-bold text-navy-900">{title}</h2>
        <Link
          href={href}
          className="text-[0.9375rem] font-medium text-navy-900 underline underline-offset-4"
        >
          {hrefLabel}
        </Link>
      </div>
      {children}
    </div>
  );
}

function upcoming(result: Result<{ items: Listing[] }>, now: number) {
  return result.ok
    ? filterListings(result.data.items, parseCommunityParams({}), now).slice(0, 3)
    : null;
}

export default async function CommunityPage() {
  const [events, opportunities, articles] = await Promise.all([
    listAllEvents(),
    listAllOpportunities(),
    listArticles(1),
  ]);
  const now = Date.now();
  const eventItems = upcoming(
    events.ok ? { ok: true, data: { items: events.data.items.map(fromEvent) } } : events,
    now,
  );
  const oppItems = upcoming(
    opportunities.ok
      ? { ok: true, data: { items: opportunities.data.items.map(fromOpportunity) } }
      : opportunities,
    now,
  );

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Community" }]}
        eyebrow="Nepali Robotics Community"
        title="Robotics events and opportunities for Nepal."
        actions={
          <>
            <Button href="/community/events" arrow>
              Browse events
            </Button>
            <Button href="/community/opportunities" variant="secondary">
              Browse opportunities
            </Button>
          </>
        }
      >
        <p>
          A curated information hub, not an events organiser. Each entry names its organiser and
          links to the official page.
        </p>
      </PageHeader>
      <CommunityTabs current="events" />

      <section aria-label="Highlights" className="bg-white py-12 lg:py-16">
        <Container className="space-y-14">
          <Block title="Upcoming events" href="/community/events" hrefLabel="All events">
            {eventItems === null ? (
              <ErrorState title="We couldn't load events right now." />
            ) : eventItems.length === 0 ? (
              <EmptyState title="No upcoming events are listed.">
                Please check back soon.
              </EmptyState>
            ) : (
              <ListingList listings={eventItems} now={now} />
            )}
          </Block>
          <Block
            title="Open opportunities"
            href="/community/opportunities"
            hrefLabel="All opportunities"
          >
            {oppItems === null ? (
              <ErrorState title="We couldn't load opportunities right now." />
            ) : oppItems.length === 0 ? (
              <EmptyState title="No current opportunities are listed.">
                Please check back soon.
              </EmptyState>
            ) : (
              <ListingList listings={oppItems} now={now} />
            )}
          </Block>
          <Block title="Latest news" href="/community/articles" hrefLabel="All articles">
            {!articles.ok ? (
              <ErrorState title="We couldn't load articles right now." />
            ) : articles.data.results.length === 0 ? (
              <EmptyState title="No articles have been published yet." />
            ) : (
              <ArticleList articles={articles.data.results.slice(0, 3)} />
            )}
          </Block>
        </Container>
      </section>

      <section aria-label="About this hub" className="bg-soft py-12">
        <Container className="grid gap-8 lg:grid-cols-2">
          <div className="max-w-[60ch]">
            <ReportCorrection subject="Community hub" />
          </div>
          <div>
            {COMMUNITY_SUBMISSIONS_ENABLED ? (
              <Button href="/community/submit" variant="secondary">
                Suggest an event or opportunity
              </Button>
            ) : (
              <p className="text-sm text-muted">
                Know of an event or opportunity we should list? Use the{" "}
                <Link
                  href="/contact"
                  className="font-medium text-navy-900 underline underline-offset-4"
                >
                  contact page
                </Link>{" "}
                to tell us.
              </p>
            )}
          </div>
        </Container>
      </section>
    </>
  );
}
