import Link from "next/link";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import type { Result } from "@/lib/api/result";
import type { Paginated } from "@/lib/api/types/common";
import type { Category, Product } from "@/lib/api/types/products";
import { categoriesFrom } from "@/lib/api/repositories/products";
import { cn } from "@/lib/cn";
import { SORT_OPTIONS, shopHref, type ShopParams } from "@/lib/shop/query";
import { ProductCard } from "./ProductCard";

interface CatalogueProps {
  /** "/shop" or "/shop/category/<slug>". Filters and pagination links are built from this. */
  basePath: string;
  params: ShopParams;
  products: Result<Paginated<Product>>;
  categories: Result<Paginated<Category> | Category[]>;
  activeCategory?: string;
}

/**
 * Catalogue body: search + sort (a plain GET form, so it works without JavaScript), category
 * navigation, product grid and previous/next pagination. Data and filtering are server-side.
 */
export function Catalogue({
  basePath,
  params,
  products,
  categories,
  activeCategory,
}: CatalogueProps) {
  const categoryList = categories.ok ? categoriesFrom(categories.data) : [];
  const filtered = Boolean(params.q || activeCategory);

  return (
    <section aria-label="Product catalogue" className="bg-white py-10 lg:py-14">
      <Container className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <form
            action={basePath}
            method="get"
            role="search"
            aria-label="Search products"
            className="space-y-4"
          >
            <div>
              <label
                htmlFor="shop-q"
                className="mb-1.5 block text-[0.9375rem] font-semibold text-navy-900"
              >
                Search
              </label>
              <input
                id="shop-q"
                name="q"
                type="search"
                defaultValue={params.q}
                placeholder="Name or SKU"
                maxLength={100}
                className="block min-h-11 w-full rounded-[2px] border border-rule-strong bg-white px-3 py-2.5 text-ink hover:border-navy-700"
              />
            </div>
            <div>
              <label
                htmlFor="shop-sort"
                className="mb-1.5 block text-[0.9375rem] font-semibold text-navy-900"
              >
                Sort by
              </label>
              <select
                id="shop-sort"
                name="sort"
                defaultValue={params.sort}
                className="block min-h-11 w-full rounded-[2px] border border-rule-strong bg-white px-3 py-2.5 text-ink hover:border-navy-700"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" variant="secondary" className="w-full">
              Apply
            </Button>
          </form>

          {categories.ok && categoryList.length > 0 ? (
            <nav aria-label="Product categories" className="mt-10">
              <h2 className="label-mono mb-3 text-muted">Categories</h2>
              <ul className="border-t border-navy-900">
                <li className="border-b border-rule">
                  <CategoryLink
                    href={shopHref("/shop", { q: params.q, sort: params.sort })}
                    active={!activeCategory}
                  >
                    All products
                  </CategoryLink>
                </li>
                {categoryList.map((category) => (
                  <li key={category.id} className="border-b border-rule">
                    <CategoryLink
                      href={shopHref(`/shop/category/${category.slug}`, {
                        q: params.q,
                        sort: params.sort,
                      })}
                      active={activeCategory === category.slug}
                    >
                      {category.name}
                    </CategoryLink>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>

        <div className="lg:col-span-9">
          {!products.ok ? (
            <ErrorState title="We couldn't load products right now." />
          ) : products.data.results.length === 0 ? (
            filtered ? (
              <EmptyState
                title="No products match your search."
                action={
                  <Button href="/shop" variant="secondary">
                    Clear filters
                  </Button>
                }
              >
                Try a different search, or look through all products.
              </EmptyState>
            ) : (
              <EmptyState
                title="The catalogue is being prepared."
                action={
                  <Button href="/contact" variant="secondary">
                    Contact us
                  </Button>
                }
              >
                No products are listed yet. Contact us to ask about components.
              </EmptyState>
            )
          ) : (
            <>
              <p
                className="label-mono mb-3 flex flex-wrap items-center justify-between gap-2 text-muted"
                aria-live="polite"
              >
                <span>
                  {products.data.count} {products.data.count === 1 ? "product" : "products"}
                  {params.q ? ` for “${params.q}”` : ""}
                </span>
                {filtered ? (
                  <Link href="/shop" className="underline underline-offset-4 hover:text-navy-900">
                    Clear filters
                  </Link>
                ) : null}
              </p>
              <ul className="grid grid-cols-2 gap-px border border-rule bg-rule md:grid-cols-3">
                {products.data.results.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </ul>
              <Pagination
                basePath={basePath}
                params={params}
                hasPrevious={products.data.previous !== null}
                hasNext={products.data.next !== null}
              />
            </>
          )}
        </div>
      </Container>
    </section>
  );
}

function CategoryLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center text-[0.9375rem]",
        active
          ? "font-bold text-navy-900 underline underline-offset-4"
          : "font-medium text-navy-900 hover:underline hover:underline-offset-4",
      )}
    >
      {children}
    </Link>
  );
}

function Pagination({
  basePath,
  params,
  hasPrevious,
  hasNext,
}: {
  basePath: string;
  params: ShopParams;
  hasPrevious: boolean;
  hasNext: boolean;
}) {
  if (!hasPrevious && !hasNext) return null;
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-4">
      {hasPrevious ? (
        <Button
          href={shopHref(basePath, { ...params, page: params.page - 1 })}
          variant="secondary"
          rel="prev"
        >
          Previous
        </Button>
      ) : (
        <span />
      )}
      <span className="label-mono text-muted">Page {params.page}</span>
      {hasNext ? (
        <Button
          href={shopHref(basePath, { ...params, page: params.page + 1 })}
          variant="secondary"
          rel="next"
          arrow
        >
          Next
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}
