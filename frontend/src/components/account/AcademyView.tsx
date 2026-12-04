"use client";

import type { ReactNode } from "react";
import { EmptyState } from "@/components/states/EmptyState";
import { Badge } from "@/components/ui/Badge";
import {
  getMyProfile,
  listMyAttendance,
  listMyBatches,
  listMyEnrollments,
} from "@/lib/api/repositories/account";
import { useResource } from "@/lib/api/useResource";
import { humanize } from "@/lib/account/labels";
import { formatDate, formatDateRange } from "@/lib/format/date";
import { ResourceView } from "./ResourceView";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="mt-12">
      <h2 className="label-mono mb-4 text-muted">{title}</h2>
      {children}
    </section>
  );
}

/**
 * Student view: only the signed-in student's own permitted records (brief §5.2). Each section
 * loads on its own, so one failing or forbidden endpoint doesn't hide the rest. No guardian,
 * contact or internal fields are requested or shown.
 */
export function AcademyView() {
  const profile = useResource(getMyProfile);
  const enrollments = useResource(listMyEnrollments);
  const batches = useResource(listMyBatches);
  const attendance = useResource(listMyAttendance);

  return (
    <>
      <h1 className="display-xl max-w-[20ch]">Your academy</h1>

      <Section title="Profile">
        <ResourceView
          state={profile.state}
          reload={profile.reload}
          errorTitle="We couldn't load your profile."
        >
          {(p) => (
            <p className="text-lg text-navy-900">
              {p.display_name}
              {p.email ? <span className="block text-base text-muted">{p.email}</span> : null}
            </p>
          )}
        </ResourceView>
      </Section>

      <Section title="Enrolments">
        <ResourceView
          state={enrollments.state}
          reload={enrollments.reload}
          errorTitle="We couldn't load your enrolments."
        >
          {(d) =>
            d.results.length === 0 ? (
              <EmptyState title="No enrolments to show yet." />
            ) : (
              <ul className="border-t-2 border-navy-900">
                {d.results.map((e) => (
                  <li
                    key={e.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-4 py-4"
                  >
                    <span>
                      <span className="font-medium text-navy-900">{e.program_title}</span>
                      {e.enrolled_at ? (
                        <span className="label-mono block text-muted">
                          Enrolled {formatDate(e.enrolled_at)}
                        </span>
                      ) : null}
                    </span>
                    <Badge>{humanize(e.status)}</Badge>
                  </li>
                ))}
              </ul>
            )
          }
        </ResourceView>
      </Section>

      <Section title="Batches">
        <ResourceView
          state={batches.state}
          reload={batches.reload}
          errorTitle="We couldn't load your batches."
        >
          {(d) =>
            d.results.length === 0 ? (
              <EmptyState title="You are not in a batch yet." />
            ) : (
              <ul className="border-t-2 border-navy-900">
                {d.results.map((b) => (
                  <li key={b.id} className="border-b border-rule px-4 py-4">
                    <span className="font-medium text-navy-900">{b.name}</span>
                    <span className="block text-muted">{b.program_title}</span>
                    <span className="label-mono mt-1 block text-muted">
                      {b.starts_on
                        ? formatDateRange(b.starts_on, b.ends_on)
                        : "Dates to be confirmed"}
                      {b.schedule ? ` · ${b.schedule}` : ""}
                      {b.instructor ? ` · ${b.instructor}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )
          }
        </ResourceView>
      </Section>

      <Section title="Attendance">
        <ResourceView
          state={attendance.state}
          reload={attendance.reload}
          errorTitle="We couldn't load your attendance."
        >
          {(d) =>
            d.results.length === 0 ? (
              <EmptyState title="No attendance records yet." />
            ) : (
              <table className="w-full max-w-2xl border-t-2 border-navy-900 text-left">
                <caption className="sr-only">Attendance records</caption>
                <thead>
                  <tr className="label-mono text-muted">
                    <th scope="col" className="py-3 pr-4 font-normal">
                      Date
                    </th>
                    <th scope="col" className="py-3 pr-4 font-normal">
                      Batch
                    </th>
                    <th scope="col" className="py-3 font-normal">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {d.results.map((a) => (
                    <tr key={a.id} className="border-t border-rule">
                      <td className="py-3 pr-4 font-mono">{formatDate(a.date)}</td>
                      <td className="py-3 pr-4">{a.batch_name}</td>
                      <td className="py-3">{humanize(a.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          }
        </ResourceView>
      </Section>
    </>
  );
}
