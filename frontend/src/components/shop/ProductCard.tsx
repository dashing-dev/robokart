import Link from "next/link";
import type { Product } from "@/lib/api/types/products";
import { formatNpr } from "@/lib/format/money";
import { ProductImage } from "./ProductImage";
import { StockBadge } from "./StockBadge";

/** One catalogue cell. The grid supplies the hairlines, so cells stay flat (no nested cards). */
export function ProductCard({ product }: { product: Product }) {
  return (
    <li className="bg-white">
      <Link
        href={`/shop/product/${product.slug}`}
        className="group flex h-full flex-col hover:bg-soft"
      >
        <ProductImage image={product.images[0]} />
        <span className="flex flex-1 flex-col gap-1 border-t border-rule p-4">
          <span className="label-mono text-muted">{product.sku}</span>
          <span className="font-display text-lg font-bold text-navy-900 group-hover:underline group-hover:underline-offset-4">
            {product.name}
          </span>
          <span className="mt-auto flex items-center justify-between gap-3 pt-3">
            <span className="font-mono text-[0.9375rem] font-medium text-ink">
              {formatNpr(product.price)}
            </span>
            <StockBadge status={product.stock_status} />
          </span>
        </span>
      </Link>
    </li>
  );
}
