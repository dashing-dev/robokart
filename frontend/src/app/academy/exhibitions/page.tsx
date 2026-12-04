import type { Metadata } from "next";
import { InquiryForm } from "@/components/forms/InquiryForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { TimelineSteps } from "@/components/sections/TimelineSteps";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { RuledList } from "@/components/ui/RuledList";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { exhibitionPage } from "@/content/academy";

export const metadata: Metadata = {
  title: "Science, Robotics and Innovation Exhibitions",
  description: exhibitionPage.lede,
  alternates: { canonical: "/academy/exhibitions" },
};

export default function ExhibitionsPage() {
  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Academy", href: "/academy" }, { label: "Exhibitions" }]}
        eyebrow="Exhibitions"
        title={exhibitionPage.title}
        actions={
          <Button href="#quotation" arrow>
            Request a quotation
          </Button>
        }
      >
        <p>{exhibitionPage.lede}</p>
      </PageHeader>

      <section aria-labelledby="model-title" className="bg-white py-14 lg:py-20">
        <Container>
          <SectionHeading
            index="01"
            label="The format"
            title="Three parts, one event"
            titleId="model-title"
          />
          <ol className="mt-12 grid border-t-2 border-navy-900 md:grid-cols-3">
            {exhibitionPage.model.map((part, i) => (
              <li
                key={part.title}
                className="border-b border-rule py-6 md:border-r md:border-b-0 md:px-6 md:first:pl-0 md:last:border-r-0"
              >
                <span className="label-mono text-muted">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-4 font-display text-2xl font-bold text-navy-900">{part.title}</h3>
                <p className="mt-3 text-muted">{part.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section aria-labelledby="examples-title" className="bg-soft py-14 lg:py-20">
        <Container>
          <SectionHeading
            index="02"
            label="Examples"
            title="What could be on show"
            titleId="examples-title"
          >
            <p>{exhibitionPage.examplesNote}</p>
          </SectionHeading>
          <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-20">
            <div>
              <h3 className="font-display text-xl font-bold text-navy-900">
                {exhibitionPage.studentTitle}
              </h3>
              <RuledList items={exhibitionPage.studentExamples} className="mt-4 bg-white" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-navy-900">
                {exhibitionPage.demoTitle}
              </h3>
              <RuledList items={exhibitionPage.demoExamples} className="mt-4 bg-white" />
              <p className="mt-5 border-l-2 border-navy-900 pl-4 text-sm text-muted">
                {exhibitionPage.safetyNote}
              </p>
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="workflow-title" className="bg-white py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading
              index="03"
              label="Process"
              title={exhibitionPage.workflowTitle}
              titleId="workflow-title"
            >
              <p>{exhibitionPage.workflowNote}</p>
            </SectionHeading>
          </div>
          <div className="lg:col-span-8">
            <TimelineSteps steps={exhibitionPage.workflow} />
          </div>
        </Container>
      </section>

      <section
        id="quotation"
        aria-labelledby="quote-title"
        className="scroll-mt-24 bg-soft py-14 lg:py-20"
      >
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="quote-title" className="display-lg">
              Request a quotation
            </h2>
            <p className="mt-4 text-muted">{exhibitionPage.pricingNote}</p>
          </div>
          <div className="border border-rule bg-white p-5 sm:p-8 lg:col-span-8">
            <InquiryForm
              initialType="exhibition"
              source="/academy/exhibitions"
              submitLabel="Request a quotation"
            />
          </div>
        </Container>
      </section>
    </>
  );
}
