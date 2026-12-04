import type { Metadata } from "next";
import { InquiryForm } from "@/components/forms/InquiryForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { RuledList } from "@/components/ui/RuledList";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { eventManagementPage } from "@/content/engineering";

export const metadata: Metadata = {
  title: "Event management",
  description: eventManagementPage.lede,
  alternates: { canonical: "/events/management" },
};

export default function EventManagementPage() {
  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Events" }, { label: "Event management" }]}
        eyebrow="Event management"
        title="Technical events, planned and run for you."
        actions={
          <>
            <Button href="#enquire" arrow>
              Plan an event
            </Button>
            <Button href="/academy/exhibitions" variant="secondary">
              School exhibitions
            </Button>
          </>
        }
      >
        <p>{eventManagementPage.lede}</p>
      </PageHeader>

      <section aria-labelledby="kinds-title" className="bg-white py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="01"
              label="Scope"
              title={eventManagementPage.examplesTitle}
              titleId="kinds-title"
            >
              <p>{eventManagementPage.examplesNote}</p>
            </SectionHeading>
          </div>
          <div className="lg:col-span-7">
            <RuledList items={eventManagementPage.examples} numbered />
          </div>
        </Container>
      </section>

      <section aria-labelledby="label-title" className="bg-soft py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="02"
              label="Transparency"
              title={eventManagementPage.labellingTitle}
              titleId="label-title"
            />
          </div>
          <p className="prose-measure text-lg text-ink lg:col-span-7">
            {eventManagementPage.labelling}
          </p>
        </Container>
      </section>

      <section
        id="enquire"
        aria-labelledby="enquire-title"
        className="scroll-mt-24 bg-white py-14 lg:py-20"
      >
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="enquire-title" className="display-lg">
              Plan an event with Robokart
            </h2>
            <p className="mt-4 text-muted">
              Tell us about the event, your organisation and when it will take place.
            </p>
          </div>
          <div className="border border-rule bg-white p-5 sm:p-8 lg:col-span-8">
            <InquiryForm
              initialType="event_management"
              source="/events/management"
              submitLabel="Send event enquiry"
            />
          </div>
        </Container>
      </section>
    </>
  );
}
