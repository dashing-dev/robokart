"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { MAX_LINE_QUANTITY } from "@/lib/cart/lines";
import { useCart } from "@/lib/cart/useCart";
import { useCartProducts } from "@/lib/cart/useCartProducts";
import { estimateLineTotal, estimateSum, formatNpr } from "@/lib/format/money";
import { isPurchasable, maxOrderable } from "@/lib/shop/stock";
import { ProductImage } from "./ProductImage";
import { QuantityStepper } from "./QuantityStepper";

export function CartView() {
  const { lines, setQuantity, remove } = useCart();
  const { stateFor, reload } = useCartProducts(lines);

  if (lines.length === 0) {
    return (
      <EmptyState
        title="Your cart is empty."
        action={
          <Button href="/shop" variant="secondary">
            Browse the shop
          </Button>
        }
      >
        Add products from the shop and they will appear here.
      </EmptyState>
    );
  }

  const states = lines.map((line) => stateFor(line.productId));
  const anyLoading = states.some((s) => s.status === "loading");
  const anyError = states.some((s) => s.status === "error");

  let blocked = anyLoading || anyError;
  const amounts: string[] = [];
  let estimateComplete = true;

  const rows = lines.map((line) => {
    const state = stateFor(line.productId);
    if (state.status === "loading") {
      return (
        <li key={line.productId} className="py-5">
          <Skeleton className="h-24 w-full" />
        </li>
      );
    }
    if (state.status === "missing" || state.status === "error") {
      if (state.status === "missing") blocked = true;
      estimateComplete = false;
      return (
        <li key={line.productId} className="flex flex-wrap items-center justify-between gap-3 py-5">
          <p className="text-ink">
            {state.status === "missing"
              ? "This product is no longer available."
              : "We couldn't load this item."}
          </p>
          <Button variant="ghost" onClick={() => remove(line.productId)}>
            Remove
          </Button>
        </li>
      );
    }

    const { product } = state;
    const purchasable = isPurchasable(product);
    const max = maxOrderable(product, MAX_LINE_QUANTITY);
    const over = product.available_quantity > 0 && line.quantity > product.available_quantity;
    if (!purchasable || over) blocked = true;
    const total = estimateLineTotal(product.price, line.quantity);
    if (total) amounts.push(total);
    else estimateComplete = false;

    return (
      <li
        key={line.productId}
        className="grid grid-cols-[88px_1fr] gap-4 py-5 sm:grid-cols-[112px_1fr_auto]"
      >
        <div className="border border-rule">
          <ProductImage image={product.images[0]} sizes="112px" className="[&_img]:p-1" />
        </div>
        <div>
          <Link
            href={`/shop/product/${product.slug}`}
            className="font-display text-lg font-semibold text-navy-900 hover:underline"
          >
            {product.name}
          </Link>
          <p className="label-mono mt-1 text-muted">SKU {product.sku}</p>
          <p className="mt-1 font-mono text-ink">{formatNpr(product.price)} each</p>
          {!purchasable ? (
            <p role="alert" className="mt-2 text-sm font-medium text-signal-strong">
              Out of stock. Remove it to continue.
            </p>
          ) : over ? (
            <p role="alert" className="mt-2 text-sm font-medium text-signal-strong">
              Only {product.available_quantity} available. Lower the quantity to continue.
            </p>
          ) : null}
        </div>
        <div className="col-span-2 flex flex-wrap items-center justify-between gap-4 sm:col-span-1 sm:flex-col sm:items-end">
          {purchasable ? (
            <QuantityStepper
              id={`qty-${line.productId}`}
              label={`Quantity for ${product.name}`}
              value={line.quantity}
              max={max}
              onChange={(n) => setQuantity(line.productId, n)}
            />
          ) : null}
          <p className="font-mono text-navy-900">{total ? formatNpr(total) : ""}</p>
          <Button variant="ghost" onClick={() => remove(line.productId)}>
            Remove
          </Button>
        </div>
      </li>
    );
  });

  const sum = estimateComplete && !anyLoading ? estimateSum(amounts) : null;

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-8">
        {anyError ? (
          <div className="mb-6">
            <ErrorState
              title="Some items couldn't be loaded."
              action={
                <Button variant="secondary" onClick={reload}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : null}
        <ul className="divide-y divide-rule border-y border-rule">{rows}</ul>
      </div>

      <aside className="lg:col-span-4" aria-label="Order summary">
        <div className="border-t-2 border-navy-900 bg-soft p-6">
          <h2 className="label-mono text-muted">Estimate</h2>
          <p className="mt-3 font-mono text-2xl text-navy-900">{sum ? formatNpr(sum) : "—"}</p>
          <p className="mt-3 text-sm text-muted">
            This is an estimate from current prices. The final total, including any delivery charge,
            is calculated by Robokart when you place the order.
          </p>
          <div className="mt-6">
            {blocked ? (
              <Button disabled size="lg" className="w-full">
                Proceed to checkout
              </Button>
            ) : (
              <Button href="/checkout" size="lg" className="w-full">
                Proceed to checkout
              </Button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
