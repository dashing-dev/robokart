import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ArrowIcon } from "@/components/ui/Button";
import type { SaasProduct } from "@/lib/api/types/saas";
import { statusLabel } from "@/lib/saas";

export function SoftwareRow({ product }: { product: SaasProduct }) {
  return (
    <li className="border-b border-rule">
      <Link
        href={`/software/${product.slug}`}
        className="group flex items-start justify-between gap-4 py-5 hover:bg-soft sm:px-3"
      >
        <span>
          <span className="font-display text-xl font-bold text-navy-900">{product.name}</span>
          {product.short_description ? (
            <span className="mt-1 block max-w-[56ch] text-muted">{product.short_description}</span>
          ) : null}
          {product.status ? (
            <span className="mt-3 block">
              <Badge>{statusLabel(product.status)}</Badge>
            </span>
          ) : null}
        </span>
        <ArrowIcon className="mt-2 shrink-0 text-navy-900 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
      </Link>
    </li>
  );
}
