import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommunityTabs } from "@/components/community/CommunityTabs";
import { ListingDetail } from "@/components/community/ListingDetail";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorState } from "@/components/states/ErrorState";
import { Container } from "@/components/ui/Container";
import { getEvent } from "@/lib/api/repositories/events";
import { fromEvent } from "@/lib/community/listing";
import { isValidSlug } from "@/lib/shop/query";

export const revalidate = 120;
type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidSlug(slug)) return { title: "Event" };
  const result = await getEvent(slug);
  if (!result.ok) return { title: "Event" };
  return {
    title: result.data.title,
    description: result.data.summary,
    alternates: { canonical: `/community/events/${slug}` },
  };
}

export default async function EventPage({ params }: { params: Params }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const result = await getEvent(slug);
  if (!result.ok && result.error.isNotFound) notFound();
  if (!result.ok) {
    return (
      <Container className="py-16">
        <ErrorState title="We couldn't load this event right now." />
      </Container>
    );
  }
  const listing = fromEvent(result.data);
  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: "Community", href: "/community" },
          { label: "Events", href: "/community/events" },
          { label: listing.title },
        ]}
        eyebrow="Event"
        title={listing.title}
      />
      <CommunityTabs current="events" />
      <ListingDetail listing={listing} now={Date.now()} />
    </>
  );
}
