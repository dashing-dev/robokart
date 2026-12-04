import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Catalogue } from "@/components/shop/Catalogue";
import { categoriesFrom, listCategories, listProducts } from "@/lib/api/repositories/products";
import { isValidSlug, parseShopParams } from "@/lib/shop/query";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const categories = await listCategories();
  const name = categories.ok
    ? categoriesFrom(categories.data).find((c) => c.slug === slug)?.name
    : undefined;
  return {
    title: name ?? "Shop category",
    alternates: { canonical: `/shop/category/${slug}` },
  };
}

export default async function ShopCategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const query = parseShopParams(await searchParams);

  const [products, categories] = await Promise.all([
    listProducts({ q: query.q, sort: query.sort, page: query.page, category: slug }),
    listCategories(),
  ]);

  // If categories loaded and this slug isn't one of them, it's a 404. If they failed to load,
  // still try to show products rather than hiding the page.
  const known = categories.ok
    ? categoriesFrom(categories.data).find((c) => c.slug === slug)
    : undefined;
  if (categories.ok && !known) notFound();

  const title = known?.name ?? slug.replace(/[-_]/g, " ");

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Shop", href: "/shop" }, { label: title }]}
        eyebrow="Shop category"
        title={title}
      />
      <Catalogue
        basePath={`/shop/category/${slug}`}
        params={query}
        products={products}
        categories={categories}
        activeCategory={slug}
      />
    </>
  );
}
