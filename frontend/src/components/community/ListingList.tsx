import Link from "next/link";
import { ArrowIcon } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  categoryLabel,
  deadlineState,
  isNational,
  modeLabel,
  type Listing,
} from "@/lib/community/listing";
import { formatDate, formatDateRange } from "@/lib/format/date";

/** The date line for a row: event dates, or the application deadline for opportunities. */
export function dateLine(l: Listing, now: number): string {
  if (l.startsAt) return formatDateRange(l.startsAt, l.endsAt);
  if (l.deadline) {
    return deadlineState(l.deadline, now) === "closed"
      ? `Closed ${formatDate(l.deadline)}`
      : `Deadline ${formatDate(l.deadline)}`;
  }
  return "Date to be confirmed";
}

export function ListingList({ listings, now }: { listings: Listing[]; now: number }) {
  return (
    <ul className="border-t-2 border-navy-900 bg-white">
      {listings.map((l) => {
        const state = deadlineState(l.deadline, now);
        return (
          <li key={`${l.kind}-${l.id}`} className="border-b border-rule">
            <Link href={l.href} className="group block px-4 py-6 hover:bg-navy-50">
              <span className="label-mono block text-muted">{dateLine(l, now)}</span>
              <span className="mt-1 flex items-start justify-between gap-4">
                <span className="font-display text-xl font-bold text-navy-900">{l.title}</span>
                <ArrowIcon className="mt-2 shrink-0 text-navy-900 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
              </span>
              {l.summary ? (
                <span className="mt-2 block max-w-[64ch] text-ink">{l.summary}</span>
              ) : null}
              <span className="mt-3 flex flex-wrap items-center gap-2">
                <Badge>{categoryLabel(l.category)}</Badge>
                <Badge>{modeLabel(l.mode)}</Badge>
                <Badge>{isNational(l) ? "Nepal" : l.country || "International"}</Badge>
                {state === "open" && l.startsAt ? (
                  <Badge>Register by {formatDate(l.deadline as string)}</Badge>
                ) : null}
                {state === "closed" && l.startsAt ? (
                  <Badge tone="signal">Registration closed</Badge>
                ) : null}
              </span>
              {l.organizer ? (
                <span className="mt-2 block text-sm text-muted">Organiser: {l.organizer}</span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
