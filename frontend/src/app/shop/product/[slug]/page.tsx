import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { AddToCart } from "@/components/shop/AddToCart";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { StockBadge } from "@/components/shop/StockBadge";
import { ErrorState } from "@/components/states/ErrorState";
import { Container } from "@/components/ui/Container";
import { getProduct } from "@/lib/api/repositories/products";
import { formatNpr } from "@/lib/format/money";
import { isValidSlug } from "@/lib/shop/query";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidSlug(slug)) return { title: "Product" };
  const result = await getProduct(slug);
  if (!result.ok) return { title: "Product" };
  const product = result.data;
  return {
    title: product.name,
    description: product.short_description,
    alternates: { canonical: `/shop/product/${slug}` },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const result = await getProduct(slug);

  if (!result.ok && result.error.isNotFound) notFound();
  if (!result.ok) {
    return (
      <Container className="py-16">
        <ErrorState title="We couldn't load this product right now." />
      </Container>
    );
  }

  const product = result.data;
  // Description format is unspecified (R6/R10). Render as plain text paragraphs, never as HTML.
  const paragraphs = product.description
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Shop", href: "/shop" }, { label: product.name }]}
        eyebrow="Product"
        title={product.name}
      />

      <section aria-label="Product details" className="bg-white py-10 lg:py-14">
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <ProductGallery images={product.images} name={product.name} />
          </div>

          <div className="lg:col-span-5">
            <p className="label-mono text-muted">SKU {product.sku}</p>
            <p className="mt-4 font-mono text-3xl font-medium text-navy-900">
              {formatNpr(product.price)}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <StockBadge status={product.stock_status} />
              {product.available_quantity > 0 ? (
                <span className="text-sm text-muted">{product.available_quantity} available</span>
              ) : null}
            </div>
            {product.short_description ? (
              <p className="mt-6 max-w-[52ch] text-lg text-ink">{product.short_description}</p>
            ) : null}
            <div className="mt-8 border-t border-rule pt-6">
              <AddToCart product={product} />
            </div>
            <p className="mt-6 text-sm text-muted">
              Price and availability are confirmed when you place your order.
            </p>
          </div>
        </Container>
      </section>

      {paragraphs.length > 0 || product.specifications.length > 0 ? (
        <section aria-label="Description and specifications" className="bg-soft py-10 lg:py-14">
          <Container className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            {paragraphs.length > 0 ? (
              <div className="lg:col-span-7">
                <h2 className="label-mono mb-4 text-muted">Description</h2>
                <div className="prose-measure space-y-4 text-ink">
                  {paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </div>
            ) : null}
            {product.specifications.length > 0 ? (
              <div className="lg:col-span-5">
                <h2 className="label-mono mb-4 text-muted">Specifications</h2>
                <dl className="border-t-2 border-navy-900 bg-white">
                  {product.specifications.map((spec, i) => (
                    <div
                      key={`${spec.name}-${i}`}
                      className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-rule px-4 py-3"
                    >
                      <dt className="text-muted">{spec.name}</dt>
                      <dd className="font-medium text-navy-900">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </Container>
        </section>
      ) : null}
    </>
  );
}
