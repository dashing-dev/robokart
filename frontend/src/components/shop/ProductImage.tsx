import Image from "next/image";
import type { MediaImage } from "@/lib/api/types/common";
import { cn } from "@/lib/cn";

/**
 * Consistent product image treatment: fixed ratio, white ground, contained (never cropped).
 * unoptimized: media host not configured yet (INTEGRATION_NOTES D6). Remove once NEXT_PUBLIC_MEDIA_HOSTS is set.
 */
export function ProductImage({
  image,
  ratio = "aspect-square",
  sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw",
  priority,
  className,
}: {
  image?: MediaImage;
  ratio?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative w-full overflow-hidden bg-white", ratio, className)}>
      {image ? (
        <Image
          src={image.url}
          alt={image.alt}
          fill
          unoptimized
          priority={priority}
          sizes={sizes}
          className="object-contain p-4"
        />
      ) : (
        <div className="label-mono flex h-full w-full items-center justify-center bg-soft text-muted">
          No photo yet
        </div>
      )}
    </div>
  );
}
