"use client";

import { useState } from "react";
import type { MediaImage } from "@/lib/api/types/common";
import { cn } from "@/lib/cn";
import { ProductImage } from "./ProductImage";

/** Main image plus keyboard-operable thumbnails. Works with zero, one or many images. */
export function ProductGallery({ images, name }: { images: MediaImage[]; name: string }) {
  const [index, setIndex] = useState(0);
  const current = images[index] ?? images[0];

  return (
    <div>
      <div className="border border-rule">
        <ProductImage
          image={current}
          sizes="(min-width: 1024px) 50vw, 100vw"
          priority
          className="[&_img]:p-6"
        />
      </div>
      {images.length > 1 ? (
        <ul className="mt-3 grid grid-cols-5 gap-2" aria-label={`${name} images`}>
          {images.map((image, i) => (
            <li key={`${image.url}-${i}`}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show image ${i + 1} of ${images.length}`}
                aria-pressed={i === index}
                className={cn(
                  "block w-full border bg-white",
                  i === index ? "border-2 border-navy-900" : "border-rule hover:border-navy-700",
                )}
              >
                <ProductImage image={image} sizes="96px" className="[&_img]:p-1" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
