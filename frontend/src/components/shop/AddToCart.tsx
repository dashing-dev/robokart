"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { Product } from "@/lib/api/types/products";
import { MAX_LINE_QUANTITY } from "@/lib/cart/lines";
import { useCart } from "@/lib/cart/useCart";
import { isPurchasable, maxOrderable } from "@/lib/shop/stock";
import { QuantityStepper } from "./QuantityStepper";

/**
 * Adds a product to the cart as product ID + quantity. No price is stored or sent.
 * Availability shown here is a convenience: the backend re-checks stock when the order is placed.
 */
export function AddToCart({ product }: { product: Product }) {
  const id = useId();
  const { add, lines } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState<number | null>(null);

  if (!isPurchasable(product)) {
    return (
      <div>
        <Button disabled size="lg" className="w-full sm:w-auto">
          Out of stock
        </Button>
        <p className="mt-3 text-sm text-muted">
          This item is currently unavailable.{" "}
          <Link href="/contact" className="font-medium text-navy-900 underline underline-offset-4">
            Ask us about it
          </Link>
          .
        </p>
      </div>
    );
  }

  const max = maxOrderable(product, MAX_LINE_QUANTITY);
  const inCart = lines.find((l) => l.productId === product.id)?.quantity ?? 0;

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-semibold text-navy-900">
          Quantity
        </label>
        <QuantityStepper
          id={id}
          label="Quantity"
          value={Math.min(quantity, max)}
          onChange={setQuantity}
          max={max}
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          size="lg"
          onClick={() => {
            const qty = Math.min(quantity, max);
            add({ productId: product.id, slug: product.slug, quantity: qty });
            setAdded(qty);
          }}
        >
          Add to cart
        </Button>
        {inCart > 0 ? (
          <Link
            href="/cart"
            className="text-[0.9375rem] font-medium text-navy-900 underline underline-offset-4"
          >
            View cart
          </Link>
        ) : null}
      </div>
      <p role="status" className="min-h-6 text-sm text-ink">
        {added !== null ? `Added ${added} to your cart.` : ""}
      </p>
    </div>
  );
}
