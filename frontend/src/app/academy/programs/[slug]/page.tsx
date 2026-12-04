import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { InquiryForm } from "@/components/forms/InquiryForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorState } from "@/components/states/ErrorState";
import { ImagePlaceholder } from "@/components/states/ImagePlaceholder";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import { getProgram } from "@/lib/api/repositories/programs";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

const DELIVERY_LABELS: Record<string, string> = {
  in_person: "In person",
  online: "Online",
  hybrid: "Hybrid",
};

const deliveryLabel = (mode: string) =>
  DELIVERY_LABELS[mode] ?? mode.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProgram(slug);
  if (!result.ok) return { title: "Program" };
  return {
    title: result.data.title,
    description: result.data.summary,
    alternates: { canonical: `/academy/programs/${slug}` },
  };
}

export default async function ProgramDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const result = await getProgram(slug);

  if (!result.ok && result.error.isNotFound) notFound();

  if (!result.ok) {
    return (
      <Container className="py-16">
        <ErrorState title="We couldn't load this program right now." />
      </Container>
    );
  }

  const program = result.data;
  // The API's description format is not yet specified (R6/R10). Render it as plain text paragraphs.
  // Never inject it as HTML.
  const paragraphs = program.description
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: "Academy", href: "/academy" },
          { label: "Programs", href: "/academy/programs" },
          { label: program.title },
        ]}
        eyebrow="Program"
        title={program.title}
      >
        <p>{program.summary}</p>
      </PageHeader>

      <section aria-label="Program details" className="bg-white py-12 lg:py-16">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {program.cover_image ? (
              <div className="relative mb-10 aspect-[16/9] w-full overflow-hidden border border-rule bg-soft">
                {/* unoptimized: the media host is not configured yet (INTEGRATION_NOTES D6). */}
                <Image
                  src={program.cover_image.url}
                  alt={program.cover_image.alt}
                  fill
                  unoptimized
                  sizes="(min-width: 1024px) 700px, 100vw"
                  className="object-cover"
                />
              </div>
            ) : (
              <ImagePlaceholder
                ratio="aspect-[16/9]"
                asset="photo of this program in progress (16:9, real photograph, alt text required)"
                className="mb-10"
              />
            )}

            <div className="prose-measure space-y-5 text-lg text-ink">
              {paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>

          <aside aria-label="At a glance" className="lg:col-span-5">
            <dl className="border-t-2 border-navy-900">
              {program.duration ? (
                <div className="border-b border-rule py-4">
                  <dt className="label-mono mb-1 text-muted">Duration</dt>
                  <dd className="font-medium text-navy-900">{program.duration}</dd>
                </div>
              ) : null}
              {program.audience.length > 0 ? (
                <div className="border-b border-rule py-4">
                  <dt className="label-mono mb-2 text-muted">For</dt>
                  <dd className="flex flex-wrap gap-2">
                    {program.audience.map((a) => (
                      <Badge key={a}>{a}</Badge>
                    ))}
                  </dd>
                </div>
              ) : null}
              {program.delivery_modes.length > 0 ? (
                <div className="border-b border-rule py-4">
                  <dt className="label-mono mb-2 text-muted">Format</dt>
                  <dd className="flex flex-wrap gap-2">
                    {program.delivery_modes.map((m) => (
                      <Badge key={m}>{deliveryLabel(m)}</Badge>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>
            <p className="mt-4 text-sm text-muted">
              Fees, dates and availability are confirmed by the academy. Send an enquiry for
              details.
            </p>
          </aside>
        </Container>
      </section>

      <section aria-labelledby="enquire-title" className="bg-soft py-12 lg:py-16">
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="enquire-title" className="display-lg">
              Request details
            </h2>
            <p className="mt-4 text-muted">
              Tell us who the program is for and we&rsquo;ll get back to you with details.
            </p>
          </div>
          <div className="border border-rule bg-white p-5 sm:p-8 lg:col-span-8">
            <InquiryForm
              initialType="course_interest"
              source={`/academy/programs/${program.slug}`}
              context={{ program: program.title, program_slug: program.slug }}
              submitLabel="Request details"
            />
          </div>
        </Container>
      </section>
    </>
  );
}
