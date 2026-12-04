import { PageHeader } from "@/components/layout/PageHeader";
import { Container } from "@/components/ui/Container";
import { organization } from "@/content/organization";

/**
 * Placeholder for legal and operational policy pages.
 * Robokart has not yet supplied the policy text, and we do not invent legal terms. When the
 * backend serves pages (GET /pages/, API_CONTRACT R6) this renders the real text instead.
 */
export function PolicyPage({ title, crumb }: { title: string; crumb: string }) {
  return (
    <>
      <PageHeader breadcrumbs={[{ label: crumb }]} eyebrow="Policy" title={title}>
        <p>This policy is being prepared.</p>
      </PageHeader>
      <section aria-label={title} className="bg-white py-12 lg:py-16">
        <Container>
          <div className="prose-measure border border-dashed border-rule-strong bg-soft/60 p-6">
            <p className="font-display text-lg font-semibold text-navy-900">
              The final text of this policy has not been published yet.
            </p>
            <p className="mt-3 text-ink">
              If you have a question in the meantime, contact {organization.name} at{" "}
              <a
                className="font-medium text-navy-900 underline underline-offset-4"
                href={organization.emailHref}
              >
                {organization.email}
              </a>{" "}
              or{" "}
              <a
                className="font-medium text-navy-900 underline underline-offset-4"
                href={organization.phoneHref}
              >
                {organization.phone}
              </a>
              .
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
