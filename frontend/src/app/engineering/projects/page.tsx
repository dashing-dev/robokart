import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/states/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { engineeringPage, researchDirections } from "@/content/engineering";

export const metadata: Metadata = {
  title: "R&D and projects",
  description: "Robokart research and development directions and project work.",
  alternates: { canonical: "/engineering/projects" },
};

export default function EngineeringProjectsPage() {
  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: "Engineering", href: "/engineering" },
          { label: "R&D and projects" },
        ]}
        eyebrow="R&D and projects"
        title="Research and project work."
        actions={
          <Button href="/contact?type=project" arrow>
            Discuss a project
          </Button>
        }
      >
        <p>{engineeringPage.researchNote}</p>
      </PageHeader>

      <section aria-labelledby="directions-title" className="bg-white py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading
              index="01"
              label="Research"
              title="Research directions"
              titleId="directions-title"
            />
          </div>
          <ul className="border-t-2 border-navy-900 lg:col-span-8">
            {researchDirections.map((item) => (
              <li key={item.title} className="border-b border-rule py-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <h3 className="font-display text-2xl font-bold text-navy-900">{item.title}</h3>
                  <Badge>{item.kind}</Badge>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="showcase-title" className="bg-soft py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading
              index="02"
              label="Showcase"
              title="Project showcase"
              titleId="showcase-title"
            />
          </div>
          <div className="lg:col-span-8">
            {/* No projects endpoint exists in the shared brief (API_CONTRACT R11). Nothing is invented. */}
            <EmptyState
              title="Project write-ups are not published yet."
              action={
                <Button href="/contact?type=project" variant="secondary">
                  Ask about our work
                </Button>
              }
            >
              Detailed write-ups, photographs and results will be listed here once the Robokart team
              has approved them for publication.
            </EmptyState>
          </div>
        </Container>
      </section>
    </>
  );
}
