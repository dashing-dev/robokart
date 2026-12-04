import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { programAreas } from "@/content/home";
import { ProgramRow } from "./ProgramRow";
import type { Result } from "@/lib/api/result";
import type { Paginated } from "@/lib/api/types/common";
import type { Program } from "@/lib/api/types/programs";

export function ProgramsSection({ programs }: { programs: Result<Paginated<Program>> }) {
  return (
    <section aria-labelledby="programs-title" className="bg-white py-14 lg:py-20">
      <Container className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading index="02" label="Academy" title="Programs" titleId="programs-title" />
          <h3 className="label-mono mt-10 mb-3 text-muted">Program areas</h3>
          <ul className="border-t border-navy-900">
            {programAreas.map((area) => (
              <li key={area} className="border-b border-rule py-3 font-medium text-navy-900">
                {area}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7 lg:pt-[7.5rem]">
          <h3 className="label-mono mb-3 text-muted">Current programs</h3>
          {!programs.ok ? (
            <ErrorState title="We couldn't load the programs right now." />
          ) : programs.data.results.length === 0 ? (
            <EmptyState
              title="Program details are being prepared."
              action={
                <Button href="/contact?type=course" variant="secondary">
                  Ask about courses
                </Button>
              }
            >
              No programs are published yet. Contact us for current courses, workshops and dates.
            </EmptyState>
          ) : (
            <ul className="border-t border-navy-900">
              {programs.data.results.slice(0, 4).map((program) => (
                <ProgramRow key={program.id} program={program} />
              ))}
            </ul>
          )}
          <div className="mt-6">
            <Button href="/academy/programs" variant="ghost" arrow className="px-0">
              All programs
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
