import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import type { Result } from "@/lib/api/result";
import type { Paginated } from "@/lib/api/types/common";
import type { SaasProduct } from "@/lib/api/types/saas";
import { SoftwareRow } from "./SoftwareRow";

export function SoftwareSection({ products }: { products: Result<Paginated<SaasProduct>> }) {
  return (
    <section aria-labelledby="software-title" className="bg-white py-14 lg:py-20">
      <Container className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading
            index="06"
            label="Software"
            title="Software products"
            titleId="software-title"
          >
            <p>Software built by Robokart, each product with its own status and link.</p>
          </SectionHeading>
          <div className="mt-8">
            <Button href="/software" variant="secondary" arrow>
              All software
            </Button>
          </div>
        </div>

        <div className="lg:col-span-7">
          {!products.ok ? (
            <ErrorState title="We couldn't load software products right now." />
          ) : products.data.results.length === 0 ? (
            <EmptyState title="No software products are listed yet.">
              Contact us if you are looking for custom software development.
            </EmptyState>
          ) : (
            <ul className="border-t border-navy-900">
              {products.data.results.slice(0, 4).map((product) => (
                <SoftwareRow key={product.id} product={product} />
              ))}
            </ul>
          )}
        </div>
      </Container>
    </section>
  );
}
