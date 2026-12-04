import { cn } from "@/lib/cn";

/**
 * Clearly replaceable image slot. Real photographs have not been supplied yet, and we do not use
 * stock robot imagery. `asset` documents exactly what is needed (also listed in the plan, §10).
 */
export function ImagePlaceholder({
  ratio = "aspect-[4/3]",
  asset,
  className,
}: {
  ratio?: string;
  asset: string;
  className?: string;
}) {
  return (
    <figure className={className}>
      <div aria-hidden="true" className={cn("w-full border border-rule-strong bg-soft", ratio)} />
      <figcaption className="label-mono mt-2 text-muted">
        Photo to be supplied &middot; {asset}
      </figcaption>
    </figure>
  );
}
