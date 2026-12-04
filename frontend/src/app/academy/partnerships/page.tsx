import type { Metadata } from "next";
import { InquiryForm } from "@/components/forms/InquiryForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { RuledList } from "@/components/ui/RuledList";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { partnershipPage } from "@/content/academy";

export const metadata: Metadata = {
  title: "Institutional partnerships",
  description: partnershipPage.lede,
  alternates: { canonical: "/academy/partnerships" },
};

export default function PartnershipsPage() {
  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Academy", href: "/academy" }, { label: "Partnerships" }]}
        eyebrow="Schools and colleges"
        title={partnershipPage.title}
        actions={
          <>
            <Button href="#partner-enquiry" arrow>
              Start a conversation
            </Button>
            <Button href="/academy/exhibitions" variant="secondary">
              Exhibitions
            </Button>
          </>
        }
      >
        <p>{partnershipPage.lede}</p>
      </PageHeader>

      <section aria-labelledby="offer-title" className="bg-white py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="01"
              label="Scope"
              title={partnershipPage.offeringsTitle}
              titleId="offer-title"
            >
              <p>{partnershipPage.offeringsNote}</p>
            </SectionHeading>
          </div>
          <div className="lg:col-span-7">
            <RuledList items={partnershipPage.offerings} numbered />
          </div>
        </Container>
      </section>

      <section aria-labelledby="who-title" className="bg-soft py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              index="02"
              label="Learners"
              title={partnershipPage.learnersTitle}
              titleId="who-title"
            />
          </div>
          <p className="prose-measure text-lg text-ink lg:col-span-7">{partnershipPage.learners}</p>
        </Container>
      </section>

      <section
        id="partner-enquiry"
        aria-labelledby="partner-form-title"
        className="scroll-mt-24 bg-white py-14 lg:py-20"
      >
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="partner-form-title" className="display-lg">
              Partner with Robokart
            </h2>
            <p className="mt-4 text-muted">
              Tell us about your institution and what you would like to explore. For an exhibition,
              use the{" "}
              <a
                href="/academy/exhibitions"
                className="font-medium text-navy-900 underline underline-offset-4"
              >
                exhibitions page
              </a>
              .
            </p>
          </div>
          <div className="border border-rule bg-white p-5 sm:p-8 lg:col-span-8">
            <InquiryForm
              initialType="institutional_partnership"
              source="/academy/partnerships"
              submitLabel="Send partnership enquiry"
            />
          </div>
        </Container>
      </section>
    </>
  );
}
