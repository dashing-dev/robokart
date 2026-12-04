import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { LearningModel } from "@/components/sections/LearningModel";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { aboutIntro, leadership, whatWeDo } from "@/content/about";
import { organization } from "@/content/organization";

export const metadata: Metadata = {
  title: "About",
  description: aboutIntro.lede,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "About" }]}
        eyebrow="About Robokart"
        title="Technology that is built, tested and used."
        actions={
          <>
            <Button href="/academy/programs" arrow>
              Explore courses
            </Button>
            <Button href="/contact" variant="secondary">
              Contact us
            </Button>
          </>
        }
      >
        <p>{aboutIntro.lede}</p>
      </PageHeader>

      <section aria-labelledby="what-title" className="bg-white py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="01"
              label="Across Robokart"
              title="What we do"
              titleId="what-title"
            >
              <p>{aboutIntro.approach}</p>
            </SectionHeading>
          </div>
          <ul className="border-t-2 border-navy-900 lg:col-span-7">
            {whatWeDo.map((item, i) => (
              <li
                key={item.title}
                className="grid grid-cols-[3rem_1fr] gap-x-4 border-b border-rule py-5 sm:grid-cols-[3rem_12rem_1fr]"
              >
                <span className="label-mono pt-1.5 text-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-display text-lg font-bold text-navy-900">{item.title}</span>
                <span className="col-start-2 text-muted sm:col-start-3">{item.body}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <LearningModel />

      <section aria-labelledby="people-title" className="bg-soft py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="03"
              label="People"
              title="Leadership and mentors"
              titleId="people-title"
            />
          </div>
          <ul className="border-t-2 border-navy-900 bg-white lg:col-span-7">
            {leadership.map((person) => (
              <li
                key={person.name}
                className="flex flex-col gap-1 border-b border-rule px-4 py-4 sm:flex-row sm:items-baseline sm:justify-between"
              >
                <span className="font-display text-lg font-bold text-navy-900">{person.name}</span>
                <span className="label-mono text-muted">{person.title}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="visit-title" className="bg-white py-14 lg:py-20">
        <Container className="grid gap-8 lg:grid-cols-12">
          <h2 id="visit-title" className="display-lg lg:col-span-5">
            Find us
          </h2>
          <address className="space-y-3 not-italic lg:col-span-7">
            <p className="text-lg text-ink">{organization.address}</p>
            <p>
              <a
                className="font-medium text-navy-900 underline underline-offset-4 hover:text-signal-strong"
                href={organization.phoneHref}
              >
                {organization.phone}
              </a>
            </p>
            <p>
              <a
                className="font-medium text-navy-900 underline underline-offset-4 hover:text-signal-strong"
                href={organization.emailHref}
              >
                {organization.email}
              </a>
            </p>
            <p className="text-muted">Instagram and Facebook: {organization.socialHandle}</p>
          </address>
        </Container>
      </section>
    </>
  );
}
