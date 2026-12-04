import type { Metadata } from "next";
import { InquiryForm } from "@/components/forms/InquiryForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { services, waysOfWorking } from "@/content/engineering";

export const metadata: Metadata = {
  title: "Project services",
  description:
    "Student and institutional project guidance, custom hardware, software, IoT, PCB design, prototypes and technical consultation from Robokart.",
  alternates: { canonical: "/engineering/services" },
};

export default function EngineeringServicesPage() {
  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: "Engineering", href: "/engineering" },
          { label: "Project services" },
        ]}
        eyebrow="Project services"
        title="Tell us what you want to build."
        actions={
          <Button href="#enquire" arrow>
            Start an enquiry
          </Button>
        }
      >
        <p>
          Robokart guides, collaborates on, prototypes and builds technology projects for students,
          institutions and organisations.
        </p>
      </PageHeader>

      <section aria-labelledby="services-title" className="bg-white py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading
              index="01"
              label="Services"
              title="What we do"
              titleId="services-title"
            />
          </div>
          <ul className="border-t-2 border-navy-900 lg:col-span-8">
            {services.map((service, i) => (
              <li
                key={service.id}
                id={service.id}
                className="grid scroll-mt-24 grid-cols-[3rem_1fr] gap-x-4 border-b border-rule py-6 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:gap-x-8"
              >
                <span className="label-mono pt-1.5 text-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-display text-xl font-bold text-navy-900">{service.title}</h3>
                  <p className="mt-2 max-w-[56ch] text-muted">{service.summary}</p>
                </div>
                <div className="col-start-2 mt-3 sm:col-start-3 sm:mt-0">
                  <Button
                    href={`/contact?type=${service.contactType}`}
                    variant="secondary"
                    aria-label={`Enquire about ${service.title}`}
                  >
                    Enquire
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="ways-title" className="bg-soft py-14 lg:py-20">
        <Container>
          <SectionHeading
            index="02"
            label="Working together"
            title={waysOfWorking.title}
            titleId="ways-title"
          >
            <p>{waysOfWorking.lede}</p>
          </SectionHeading>
          <ol className="mt-12 grid border-t-2 border-navy-900 sm:grid-cols-2 lg:grid-cols-4">
            {waysOfWorking.modes.map((mode, i) => (
              <li
                key={mode.title}
                className="border-b border-rule bg-white px-5 py-6 sm:border-r lg:border-b-0 lg:last:border-r-0"
              >
                <span className="label-mono text-muted">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-4 font-display text-xl font-bold text-navy-900">{mode.title}</h3>
                <p className="mt-2 text-muted">{mode.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 max-w-[68ch] border-l-2 border-navy-900 pl-4 text-sm text-muted">
            {waysOfWorking.authorshipNote}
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
              Start an enquiry
            </h2>
            <p className="mt-4 text-muted">
              Describe the project, what you want to achieve and when. We&rsquo;ll reply to talk
              through the right way of working.
            </p>
          </div>
          <div className="border border-rule bg-white p-5 sm:p-8 lg:col-span-8">
            <InquiryForm
              initialType="project_development"
              allowTypeChange
              types={["project_development", "hardware_software_solution", "general"]}
              source="/engineering/services"
              submitLabel="Send project enquiry"
            />
          </div>
        </Container>
      </section>
    </>
  );
}
