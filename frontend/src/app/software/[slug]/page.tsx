import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { InquiryForm } from "@/components/forms/InquiryForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorState } from "@/components/states/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { getSaasProductBySlug } from "@/lib/api/repositories/saas";
import { safeHttpUrl, statusLabel } from "@/lib/saas";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getSaasProductBySlug(slug);
  if (!result.ok || !result.data) return { title: "Software" };
  return {
    title: result.data.name,
    description: result.data.short_description,
    alternates: { canonical: `/software/${slug}` },
  };
}

export default async function SoftwareDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const result = await getSaasProductBySlug(slug);

  if (!result.ok) {
    return (
      <Container className="py-16">
        <ErrorState title="We couldn't load this product right now." />
      </Container>
    );
  }
  if (!result.data) notFound();

  const product = result.data;
  const demoUrl = safeHttpUrl(product.demo_url);
  const isLiveOrBeta = product.status === "live" || product.status === "beta";

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Software", href: "/software" }, { label: product.name }]}
        eyebrow="Software product"
        title={product.name}
        actions={
          demoUrl && product.status !== "discontinued" ? (
            <Button href={demoUrl} arrow>
              {isLiveOrBeta ? "Open product site" : "Open demo"}
            </Button>
          ) : undefined
        }
      >
        {product.short_description ? <p>{product.short_description}</p> : null}
      </PageHeader>

      <section aria-label="Product details" className="bg-white py-12 lg:py-16">
        <Container className="grid gap-10 lg:grid-cols-12">
          <dl className="border-t-2 border-navy-900 lg:col-span-5">
            {product.status ? (
              <div className="border-b border-rule py-4">
                <dt className="label-mono mb-2 text-muted">Status</dt>
                <dd>
                  <Badge>{statusLabel(product.status)}</Badge>
                  {product.status === "discontinued" ? (
                    <p className="mt-3 text-sm text-muted">This product is no longer offered.</p>
                  ) : null}
                  {product.status === "coming_soon" ? (
                    <p className="mt-3 text-sm text-muted">
                      This product is not available yet. Get in touch to ask about it.
                    </p>
                  ) : null}
                </dd>
              </div>
            ) : null}
            {demoUrl ? (
              <div className="border-b border-rule py-4">
                <dt className="label-mono mb-1 text-muted">Product site</dt>
                <dd className="break-all text-sm text-muted">
                  Opens the product&rsquo;s own site: {new URL(demoUrl).host}
                </dd>
              </div>
            ) : null}
          </dl>

          {product.logo ? (
            <div className="lg:col-span-7">
              <div className="relative aspect-[3/2] w-full max-w-md overflow-hidden border border-rule bg-white">
                {/* unoptimized: media host not configured yet (INTEGRATION_NOTES D6). */}
                <Image
                  src={product.logo.url}
                  alt={product.logo.alt}
                  fill
                  unoptimized
                  sizes="(min-width: 1024px) 448px, 100vw"
                  className="object-contain p-6"
                />
              </div>
            </div>
          ) : null}
        </Container>
      </section>

      <section aria-labelledby="ask-title" className="bg-soft py-12 lg:py-16">
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="ask-title" className="display-lg">
              Ask about {product.name}
            </h2>
            <p className="mt-4 text-muted">
              Questions, demo requests or ideas. Send a message and we&rsquo;ll reply.
            </p>
          </div>
          <div className="border border-rule bg-white p-5 sm:p-8 lg:col-span-8">
            <InquiryForm
              initialType="general"
              source={`/software/${product.slug}`}
              context={{ product: product.name, product_slug: product.slug }}
              submitLabel="Send message"
            />
          </div>
        </Container>
      </section>
    </>
  );
}
