import type { Metadata } from "next";
import { InquiryForm } from "@/components/forms/InquiryForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { Container } from "@/components/ui/Container";
import { organization } from "@/content/organization";
import { resolveInquiryType } from "@/lib/inquiries/config";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact ${organization.name} in ${organization.address}.`,
  alternates: { canonical: "/contact" },
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[] }>;
}) {
  const { type } = await searchParams;
  const initialType = resolveInquiryType(type);

  return (
    <>
      <PageHeader breadcrumbs={[{ label: "Contact" }]} eyebrow="Contact" title="Get in touch">
        <p>
          Course enquiries, school partnerships, exhibitions, event management and project
          development all start here.
        </p>
      </PageHeader>

      <section aria-label="Contact form and details" className="bg-white py-12 lg:py-16">
        <Container className="grid gap-12 lg:grid-cols-12">
          <aside aria-label="Contact details" className="lg:col-span-4">
            <dl className="border-t-2 border-navy-900">
              <div className="border-b border-rule py-4">
                <dt className="label-mono mb-1 text-muted">Visit</dt>
                <dd className="text-ink">{organization.address}</dd>
              </div>
              <div className="border-b border-rule py-4">
                <dt className="label-mono mb-1 text-muted">Phone</dt>
                <dd>
                  <a
                    className="font-medium text-navy-900 underline underline-offset-4 hover:text-signal-strong"
                    href={organization.phoneHref}
                  >
                    {organization.phone}
                  </a>
                </dd>
              </div>
              <div className="border-b border-rule py-4">
                <dt className="label-mono mb-1 text-muted">Email</dt>
                <dd>
                  <a
                    className="font-medium text-navy-900 underline underline-offset-4 hover:text-signal-strong"
                    href={organization.emailHref}
                  >
                    {organization.email}
                  </a>
                </dd>
              </div>
              <div className="border-b border-rule py-4">
                <dt className="label-mono mb-1 text-muted">Instagram and Facebook</dt>
                <dd className="text-ink">{organization.socialHandle}</dd>
              </div>
            </dl>
          </aside>

          <div className="border border-rule bg-white p-5 sm:p-8 lg:col-span-8">
            {/* key resets the form if the ?type= query changes between navigations */}
            <InquiryForm
              key={initialType}
              initialType={initialType}
              allowTypeChange
              source="/contact"
            />
          </div>
        </Container>
      </section>
    </>
  );
}
