import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { SoftwareRow } from "@/components/sections/SoftwareRow";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { listSaasProducts } from "@/lib/api/repositories/saas";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Software",
  description: "Software products built by Robokart Innovation Academy.",
  alternates: { canonical: "/software" },
};

export default async function SoftwarePage() {
  const products = await listSaasProducts();

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Software" }]}
        eyebrow="Software"
        title="Software built by Robokart."
        actions={
          <Button href="/contact?type=solution" variant="secondary">
            Need custom software?
          </Button>
        }
      >
        <p>
          Each product is separate, with its own status and, where it exists, its own site or demo.
        </p>
      </PageHeader>

      <section aria-label="Software products" className="bg-white py-12 lg:py-16">
        <Container>
          {!products.ok ? (
            <ErrorState title="We couldn't load software products right now." />
          ) : products.data.results.length === 0 ? (
            <EmptyState
              title="No software products are listed yet."
              action={
                <Button href="/contact?type=solution" variant="secondary">
                  Ask about custom software
                </Button>
              }
            >
              Products will appear here when they are ready to be listed. If you need software built
              for you, get in touch.
            </EmptyState>
          ) : (
            <ul className="border-t-2 border-navy-900">
              {products.data.results.map((product) => (
                <SoftwareRow key={product.id} product={product} />
              ))}
            </ul>
          )}
        </Container>
      </section>
    </>
  );
}
