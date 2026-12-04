import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Catalogue } from "@/components/shop/Catalogue";
import { listCategories, listProducts } from "@/lib/api/repositories/products";
import { parseShopParams } from "@/lib/shop/query";

export const metadata: Metadata = {
  title: "Shop",
  description: "Robotics and electronics components from Robokart Innovation Academy.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseShopParams(await searchParams);
  const [products, categories] = await Promise.all([
    listProducts({ q: params.q, sort: params.sort, page: params.page }),
    listCategories(),
  ]);

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Shop" }]}
        eyebrow="Shop"
        title="Components to build with."
      >
        <p>Robotics and electronics components for students, makers and engineers.</p>
      </PageHeader>
      <Catalogue basePath="/shop" params={params} products={products} categories={categories} />
    </>
  );
}
