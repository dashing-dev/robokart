import type { Metadata } from "next";
import { CommunityTabs } from "@/components/community/CommunityTabs";
import { ListingIndex } from "@/components/community/ListingIndex";
import { PageHeader } from "@/components/layout/PageHeader";
import { listAllOpportunities } from "@/lib/api/repositories/opportunities";
import { parseCommunityParams } from "@/lib/community/filter";
import { fromOpportunity } from "@/lib/community/listing";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Robotics opportunities",
  description:
    "Scholarships, internships and programmes relevant to Nepali robotics and technology students, with deadlines and official links.",
  alternates: { canonical: "/community/opportunities" },
};

export default async function CommunityOpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseCommunityParams(await searchParams);
  const result = await listAllOpportunities();
  const now = Date.now();
  const mapped = result.ok
    ? { ok: true as const, data: { ...result.data, items: result.data.items.map(fromOpportunity) } }
    : result;

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Community", href: "/community" }, { label: "Opportunities" }]}
        eyebrow="Nepali Robotics Community"
        title="Opportunities with deadlines."
      >
        <p>
          Scholarships, internships and programmes. Check the deadline and the official page before
          you apply.
        </p>
      </PageHeader>
      <CommunityTabs current="opportunities" />
      <ListingIndex
        basePath="/community/opportunities"
        result={mapped}
        params={params}
        now={now}
        noun="Opportunities"
      />
    </>
  );
}
