"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getProduct } from "@/lib/api/repositories/products";
import type { Product } from "@/lib/api/types/products";
import type { CartLine } from "./lines";

export type LineState =
  | { status: "loading" }
  | { status: "ok"; product: Product }
  | { status: "missing" } // product no longer exists
  | { status: "error" }; // could not be loaded

/**
 * Loads current product data (name, price, stock, image) for each cart line, always fresh.
 * There is no multi-product endpoint yet (API_CONTRACT R2), so this issues one request per line.
 * Replace with a single call when R2 is available.
 */
export function useCartProducts(lines: CartLine[]) {
  const [states, setStates] = useState<Record<string, LineState>>({});
  const [reloadToken, setReloadToken] = useState(0);

  // Re-fetch only when the set of products changes (not on quantity edits) or on explicit reload.
  const key = useMemo(
    () =>
      lines
        .map((l) => `${l.productId}:${l.slug}`)
        .sort()
        .join("|"),
    [lines],
  );

  useEffect(() => {
    let cancelled = false;
    const targets = key
      ? key.split("|").map((entry) => {
          const index = entry.indexOf(":");
          return { productId: entry.slice(0, index), slug: entry.slice(index + 1) };
        })
      : [];

    for (const { productId, slug } of targets) {
      void getProduct(slug, { fresh: true }).then((result) => {
        if (cancelled) return;
        setStates((prev) => ({
          ...prev,
          [productId]: result.ok
            ? { status: "ok", product: result.data }
            : result.error.isNotFound
              ? { status: "missing" }
              : { status: "error" },
        }));
      });
    }
    return () => {
      cancelled = true;
    };
  }, [key, reloadToken]);

  const reload = useCallback(() => {
    setStates({});
    setReloadToken((n) => n + 1);
  }, []);

  const stateFor = useCallback(
    (productId: string): LineState => states[productId] ?? { status: "loading" },
    [states],
  );

  return { stateFor, reload };
}
