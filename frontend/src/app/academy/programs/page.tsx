import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProgramRow } from "@/components/sections/ProgramRow";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/cn";
import { listPrograms } from "@/lib/api/repositories/programs";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Programs",
  description: "Robokart Innovation Academy courses, workshops and programs.",
  alternates: { canonical: "/academy/programs" },
};

interface SearchParams {
  audience?: string | string[];
}

export default async function ProgramsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const selected = (Array.isArray(params.audience) ? params.audience[0] : params.audience) ?? "";
  const programs = await listPrograms();

  // Filter options come from the data itself, so we never offer a filter that would be empty.
  // NOTE: filters run on the first page of results. Server-side filtering/pagination is pending
  // the backend's parameter names (API_CONTRACT R8).
  const audiences = programs.ok
    ? Array.from(new Set(programs.data.results.flatMap((p) => p.audience))).sort()
    : [];
  const visible = programs.ok
    ? programs.data.results.filter((p) => !selected || p.audience.includes(selected))
    : [];

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Academy", href: "/academy" }, { label: "Programs" }]}
        eyebrow="Academy"
        title="Programs"
        actions={
          <Button href="/contact?type=course" variant="secondary">
            Ask about courses
          </Button>
        }
      >
        <p>
          Practical courses and workshops in robotics, electronics, drones, AI and more. Contact us
          for current dates and details.
        </p>
      </PageHeader>

      <section aria-label="Program list" className="bg-white py-12 lg:py-16">
        <Container>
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
            <div className="grid gap-10 lg:grid-cols-12">
              {audiences.length > 1 ? (
                <nav aria-label="Filter programs by audience" className="lg:col-span-3">
                  <h2 className="label-mono mb-3 text-muted">Audience</h2>
                  <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-0 lg:border-t lg:border-navy-900">
                    {[
                      { label: "All", value: "" },
                      ...audiences.map((a) => ({ label: a, value: a })),
                    ].map((option) => {
                      const active = option.value === selected;
                      const href = option.value
                        ? `/academy/programs?audience=${encodeURIComponent(option.value)}`
                        : "/academy/programs";
                      return (
                        <li key={option.label} className="lg:border-b lg:border-rule">
                          <Link
                            href={href}
                            aria-current={active ? "true" : undefined}
                            className={cn(
                              "inline-flex min-h-11 items-center border px-3 text-[0.9375rem] font-medium lg:w-full lg:border-0 lg:px-0",
                              active
                                ? "border-navy-900 bg-navy-900 text-white lg:bg-transparent lg:font-bold lg:text-navy-900 lg:underline lg:underline-offset-4"
                                : "border-rule-strong text-navy-900 hover:border-navy-900",
                            )}
                          >
                            {option.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              ) : null}

              <div className={audiences.length > 1 ? "lg:col-span-9" : "lg:col-span-12"}>
                <p className="label-mono mb-3 text-muted" aria-live="polite">
                  {visible.length} {visible.length === 1 ? "program" : "programs"}
                  {selected ? ` for ${selected}` : ""}
                </p>
                {visible.length === 0 ? (
                  <EmptyState
                    title="No programs match this filter."
                    action={
                      <Button href="/academy/programs" variant="secondary">
                        Show all programs
                      </Button>
                    }
                  />
                ) : (
                  <ul className="border-t-2 border-navy-900">
                    {visible.map((program) => (
                      <ProgramRow key={program.id} program={program} />
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
