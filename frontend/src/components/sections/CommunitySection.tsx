import Link from "next/link";
import { ArrowIcon, Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import type { Result } from "@/lib/api/result";
import type { Paginated } from "@/lib/api/types/common";
import type { CommunityEvent } from "@/lib/api/types/events";
import { formatDateRange } from "@/lib/format/date";

export function CommunitySection({ events }: { events: Result<Paginated<CommunityEvent>> }) {
  return (
    <section aria-labelledby="community-title" className="bg-soft py-14 lg:py-20">
      <Container className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading
            index="05"
            label="Events and community"
            title="Events and the Nepali robotics community"
            titleId="community-title"
          >
            <p>
              Robokart events, plus a curated hub of robotics competitions, workshops and
              opportunities from Nepal and abroad. Each listing links to its official source.
            </p>
          </SectionHeading>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button href="/community" arrow>
              Explore the community
            </Button>
            <Button href="/community/events" variant="secondary">
              All events
            </Button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <h3 className="label-mono mb-3 text-muted">Upcoming</h3>
          {!events.ok ? (
            <ErrorState title="We couldn't load events right now." />
          ) : events.data.results.length === 0 ? (
            <EmptyState title="No events are listed at the moment.">
              Check the community hub for competitions, workshops and opportunities.
            </EmptyState>
          ) : (
            <ul className="border-t border-navy-900 bg-white">
              {events.data.results.slice(0, 4).map((event) => (
                <li key={event.id} className="border-b border-rule">
                  <Link
                    href={`/community/events/${event.slug}`}
                    className="group block px-4 py-5 hover:bg-navy-50"
                  >
                    <span className="label-mono block text-muted">
                      {formatDateRange(event.starts_at, event.ends_at)}
                    </span>
                    <span className="mt-1 flex items-start justify-between gap-4">
                      <span className="font-display text-xl font-bold text-navy-900">
                        {event.title}
                      </span>
                      <ArrowIcon className="mt-2 shrink-0 text-navy-900 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
                    </span>
                    <span className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge>{event.location_type === "online" ? "Online" : "In person"}</Badge>
                      <span className="text-sm text-muted">
                        {event.organizer}
                        {event.location ? ` · ${event.location}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </section>
  );
}
