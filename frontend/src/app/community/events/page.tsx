import type { Metadata } from "next";
import { CommunityTabs } from "@/components/community/CommunityTabs";
import { ListingIndex } from "@/components/community/ListingIndex";
import { PageHeader } from "@/components/layout/PageHeader";
import { listAllEvents } from "@/lib/api/repositories/events";
import { parseCommunityParams } from "@/lib/community/filter";
import { fromEvent } from "@/lib/community/listing";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Robotics and technology events",
  description:
    "A curated list of robotics competitions, hackathons, workshops and conferences in Nepal and abroad, with links to the official source.",
  alternates: { canonical: "/community/events" },
};

export default async function CommunityEventsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseCommunityParams(await searchParams);
  const result = await listAllEvents();
  const now = Date.now();
  const mapped = result.ok
    ? { ok: true as const, data: { ...result.data, items: result.data.items.map(fromEvent) } }
    : result;

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Community", href: "/community" }, { label: "Events" }]}
        eyebrow="Nepali Robotics Community"
        title="Events in Nepal and abroad."
      >
        <p>
          Competitions, hackathons, science fairs, workshops and conferences. Every entry shows its
          organiser and links to the official page.
        </p>
      </PageHeader>
      <CommunityTabs current="events" />
      <ListingIndex
        basePath="/community/events"
        result={mapped}
        params={params}
        now={now}
        noun="Events"
      />
    </>
  );
}
