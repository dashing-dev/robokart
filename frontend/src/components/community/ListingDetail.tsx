import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import {
  categoryLabel,
  deadlineState,
  isNational,
  modeLabel,
  type Listing,
} from "@/lib/community/listing";
import { formatDate, formatDateRange } from "@/lib/format/date";
import { ReportCorrection } from "./ReportCorrection";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-rule px-4 py-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-navy-900">{children}</dd>
    </div>
  );
}

/** Shared detail body for events and opportunities. Rows appear only when the data exists. */
export function ListingDetail({ listing: l, now }: { listing: Listing; now: number }) {
  const paragraphs = l.description
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const state = deadlineState(l.deadline, now);
  const deadlineLabel = l.kind === "event" ? "Registration deadline" : "Application deadline";
  const place = [l.location, l.country].filter(Boolean).join(", ");

  return (
    <section aria-label="Details" className="bg-white py-10 lg:py-14">
      <Container className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{categoryLabel(l.category)}</Badge>
            <Badge>{modeLabel(l.mode)}</Badge>
            <Badge>{isNational(l) ? "Nepal" : "International"}</Badge>
          </div>
          {l.summary ? <p className="mt-6 max-w-[60ch] text-lg text-ink">{l.summary}</p> : null}
          {paragraphs.length > 0 ? (
            <div className="prose-measure mt-6 space-y-4 text-ink">
              {paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          ) : null}
          {l.eligibility ? (
            <div className="mt-8">
              <h2 className="label-mono mb-3 text-muted">Eligibility and participation</h2>
              <p className="max-w-[60ch] text-ink">{l.eligibility}</p>
            </div>
          ) : null}
        </div>

        <aside className="lg:col-span-5" aria-label="Key facts">
          <dl className="border-t-2 border-navy-900 bg-soft">
            {l.organizer ? <Row label="Organiser">{l.organizer}</Row> : null}
            {l.startsAt ? <Row label="Dates">{formatDateRange(l.startsAt, l.endsAt)}</Row> : null}
            {l.deadline ? (
              <Row label={deadlineLabel}>
                {formatDate(l.deadline)}
                {state === "closed" ? " (closed)" : ""}
              </Row>
            ) : null}
            {place ? <Row label="Location">{place}</Row> : null}
            <Row label="Format">{modeLabel(l.mode)}</Row>
            {l.checkedAt ? <Row label="Last checked">{formatDate(l.checkedAt)}</Row> : null}
          </dl>
          <p className="mt-3 text-sm text-muted">Dates are shown in Nepal time.</p>
          <div className="mt-6">
            {l.officialUrl ? (
              <Button
                href={l.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                arrow
                size="lg"
              >
                Official page
              </Button>
            ) : (
              <p className="border border-dashed border-rule-strong p-4 text-sm text-muted">
                No official link has been provided for this entry.
              </p>
            )}
          </div>
          <div className="mt-8 border-t border-rule pt-6">
            <ReportCorrection subject={l.title} />
          </div>
        </aside>
      </Container>
    </section>
  );
}
