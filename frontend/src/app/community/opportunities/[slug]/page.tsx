import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommunityTabs } from "@/components/community/CommunityTabs";
import { ListingDetail } from "@/components/community/ListingDetail";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorState } from "@/components/states/ErrorState";
import { Container } from "@/components/ui/Container";
import { getOpportunity } from "@/lib/api/repositories/opportunities";
import { fromOpportunity } from "@/lib/community/listing";
import { isValidSlug } from "@/lib/shop/query";

export const revalidate = 120;
type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidSlug(slug)) return { title: "Opportunity" };
  const result = await getOpportunity(slug);
  if (!result.ok) return { title: "Opportunity" };
  return {
    title: result.data.title,
    description: result.data.summary,
    alternates: { canonical: `/community/opportunities/${slug}` },
  };
}

export default async function OpportunityPage({ params }: { params: Params }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const result = await getOpportunity(slug);
  if (!result.ok && result.error.isNotFound) notFound();
  if (!result.ok) {
    return (
      <Container className="py-16">
        <ErrorState title="We couldn't load this opportunity right now." />
      </Container>
    );
  }
  const listing = fromOpportunity(result.data);
  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: "Community", href: "/community" },
          { label: "Opportunities", href: "/community/opportunities" },
          { label: listing.title },
        ]}
        eyebrow="Opportunity"
        title={listing.title}
      />
      <CommunityTabs current="opportunities" />
      <ListingDetail listing={listing} now={Date.now()} />
    </>
  );
}
