import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { LearningModel } from "@/components/sections/LearningModel";
import { ProgramRow } from "@/components/sections/ProgramRow";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { ArrowIcon, Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { RuledList } from "@/components/ui/RuledList";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { academyOverview } from "@/content/academy";
import { programAreas } from "@/content/home";
import { listPrograms } from "@/lib/api/repositories/programs";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Academy",
  description: academyOverview.lede,
  alternates: { canonical: "/academy" },
};

const routes = [
  {
    index: "01",
    title: "Programs",
    body: "Courses, workshops and programs for students and professionals.",
    href: "/academy/programs",
  },
  {
    index: "02",
    title: "Institutional partnerships",
    body: "Training, clubs, projects and mentorship for schools and colleges.",
    href: "/academy/partnerships",
  },
  {
    index: "03",
    title: "Exhibitions",
    body: "Science, robotics and innovation exhibitions for schools.",
    href: "/academy/exhibitions",
  },
];

export default async function AcademyPage() {
  const programs = await listPrograms();

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Academy" }]}
        eyebrow="Academy"
        title="Learn by building real technology."
        actions={
          <>
            <Button href="/academy/programs" arrow>
              See programs
            </Button>
            <Button href="/contact?type=course" variant="secondary">
              Ask about courses
            </Button>
          </>
        }
      >
        <p>{academyOverview.lede}</p>
      </PageHeader>

      <section aria-label="Academy sections" className="bg-white py-12 lg:py-16">
        <Container>
          <ul className="border-t-2 border-navy-900">
            {routes.map((route) => (
              <li key={route.href} className="border-b border-rule">
                <Link
                  href={route.href}
                  className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-4 py-6 hover:bg-soft sm:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:gap-x-8 sm:px-3"
                >
                  <span className="label-mono text-muted">{route.index}</span>
                  <span className="font-display text-2xl font-bold text-navy-900">
                    {route.title}
                  </span>
                  <span className="col-span-3 col-start-1 mt-1 text-muted sm:col-span-1 sm:col-start-auto sm:mt-0">
                    {route.body}
                  </span>
                  <ArrowIcon className="text-navy-900 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <LearningModel />

      <section aria-labelledby="areas-title" className="bg-white py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="02"
              label="Program areas"
              title="What you can learn"
              titleId="areas-title"
            >
              <p>{academyOverview.learners}</p>
            </SectionHeading>
          </div>
          <div className="lg:col-span-7">
            <RuledList items={programAreas} numbered />
          </div>
        </Container>
      </section>

      <section aria-labelledby="formats-title" className="bg-soft py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="03"
              label="Formats"
              title={academyOverview.formatsTitle}
              titleId="formats-title"
            >
              <p>{academyOverview.formatsNote}</p>
            </SectionHeading>
          </div>
          <dl className="border-t-2 border-navy-900 bg-white lg:col-span-7">
            {academyOverview.formats.map((format) => (
              <div
                key={format.label}
                className="flex flex-col gap-1 border-b border-rule px-4 py-4 sm:flex-row sm:items-baseline sm:justify-between"
              >
                <dt className="font-display text-lg font-bold text-navy-900">{format.label}</dt>
                <dd className="text-muted">{format.detail}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <section aria-labelledby="current-title" className="bg-white py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="04"
              label="Programs"
              title="Current programs"
              titleId="current-title"
            />
          </div>
          <div className="lg:col-span-7">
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
              <>
                <ul className="border-t border-navy-900">
                  {programs.data.results.slice(0, 5).map((program) => (
                    <ProgramRow key={program.id} program={program} />
                  ))}
                </ul>
                <div className="mt-6">
                  <Button href="/academy/programs" variant="ghost" arrow className="px-0">
                    All programs
                  </Button>
                </div>
              </>
            )}
          </div>
        </Container>
      </section>
    </>
  );
}
