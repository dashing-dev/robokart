import { cn } from "@/lib/cn";

/** Plain ruled list: hairline between items, navy rule on top. Optional mono numbering. */
export function RuledList({
  items,
  numbered = false,
  className,
}: {
  items: string[];
  numbered?: boolean;
  className?: string;
}) {
  return (
    <ul className={cn("border-t border-navy-900", className)}>
      {items.map((item, i) => (
        <li key={item} className="flex gap-4 border-b border-rule py-3 text-ink">
          {numbered ? (
            <span className="label-mono pt-1 text-muted">{String(i + 1).padStart(2, "0")}</span>
          ) : null}
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
