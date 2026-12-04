import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { ArrowIcon, Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { engineeringPage, researchDirections, services } from "@/content/engineering";

export const metadata: Metadata = {
  title: "Engineering and R&D",
  description: engineeringPage.lede,
  alternates: { canonical: "/engineering" },
};

const routes = [
  {
    index: "01",
    title: "Project services",
    body: "Hardware, software, IoT, PCB and project guidance.",
    href: "/engineering/services",
  },
  {
    index: "02",
    title: "R&D and projects",
    body: "Research directions and project work.",
    href: "/engineering/projects",
  },
  {
    index: "03",
    title: "Software",
    body: "Software products built by Robokart.",
    href: "/software",
  },
  {
    index: "04",
    title: "Event management",
    body: "Technical events planned and run for other organisations.",
    href: "/events/management",
  },
];

export default function EngineeringPage() {
  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Engineering" }]}
        eyebrow="Engineering and R&D"
        title="Hardware, software and research, built to work."
        actions={
          <>
            <Button href="/engineering/services" arrow>
              See project services
            </Button>
            <Button href="/contact?type=project" variant="secondary">
              Discuss a project
            </Button>
          </>
        }
      >
        <p>{engineeringPage.lede}</p>
      </PageHeader>

      <section aria-label="Engineering sections" className="bg-white py-12 lg:py-16">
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

      <section aria-labelledby="eng-services-title" className="bg-soft py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="01"
              label="Services"
              title="What we build"
              titleId="eng-services-title"
            />
            <div className="mt-8">
              <Button href="/engineering/services" variant="secondary" arrow>
                Service details
              </Button>
            </div>
          </div>
          <ul className="border-t-2 border-navy-900 bg-white lg:col-span-7">
            {services.map((service, i) => (
              <li
                key={service.id}
                className="flex gap-4 border-b border-rule px-4 py-3.5 font-medium text-navy-900"
              >
                <span className="label-mono pt-1 text-muted">{String(i + 1).padStart(2, "0")}</span>
                {service.title}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="eng-research-title" className="bg-white py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="02"
              label="Research"
              title="Research directions"
              titleId="eng-research-title"
            >
              <p>{engineeringPage.researchNote}</p>
            </SectionHeading>
          </div>
          <ul className="border-t-2 border-navy-900 lg:col-span-7">
            {researchDirections.map((item) => (
              <li
                key={item.title}
                className="flex flex-col gap-1 border-b border-rule py-5 sm:flex-row sm:items-baseline sm:justify-between"
              >
                <span className="font-display text-xl font-bold text-navy-900">{item.title}</span>
                <span className="label-mono text-muted">{item.kind}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
