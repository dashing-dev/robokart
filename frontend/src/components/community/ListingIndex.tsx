import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { Container } from "@/components/ui/Container";
import type { Result } from "@/lib/api/result";
import { categoriesOf, filterListings, type CommunityParams } from "@/lib/community/filter";
import type { Listing } from "@/lib/community/listing";
import { ListingFilters } from "./ListingFilters";
import { ListingList } from "./ListingList";
import { ReportCorrection } from "./ReportCorrection";

/** Filter bar + list + states for events and opportunities. Filtering is server-side on the full set. */
export function ListingIndex({
  basePath,
  result,
  params,
  now,
  noun,
}: {
  basePath: string;
  result: Result<{ items: Listing[]; partial: boolean }>;
  params: CommunityParams;
  now: number;
  noun: string;
}) {
  return (
    <section aria-label={`${noun} list`} className="bg-white py-10 lg:py-14">
      <Container>
        {!result.ok ? (
          <ErrorState title={`We couldn't load ${noun.toLowerCase()} right now.`} />
        ) : (
          <>
            <ListingFilters
              action={basePath}
              params={params}
              categories={categoriesOf(result.data.items)}
            />
            <div className="mt-10">
              {(() => {
                const shown = filterListings(result.data.items, params, now);
                if (shown.length === 0) {
                  return (
                    <EmptyState title={`No ${noun.toLowerCase()} match these filters.`}>
                      {result.data.items.length === 0
                        ? "Nothing has been published here yet. Please check back soon."
                        : "Try changing or resetting the filters."}
                    </EmptyState>
                  );
                }
                return (
                  <>
                    <p className="label-mono mb-3 text-muted" role="status">
                      {shown.length} {shown.length === 1 ? "entry" : "entries"}
                    </p>
                    {result.data.partial ? (
                      <p className="mb-3 text-sm text-muted">
                        This list may be incomplete. Please try again shortly.
                      </p>
                    ) : null}
                    <ListingList listings={shown} now={now} />
                  </>
                );
              })()}
            </div>
            <div className="mt-10 max-w-[64ch]">
              <ReportCorrection subject={noun} />
            </div>
          </>
        )}
      </Container>
    </section>
  );
}
