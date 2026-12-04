import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Numbered section header ("spec sheet" device): mono index + label above a display heading.
 * `tone="dark"` is for navy backgrounds.
 */
export function SectionHeading({
  index,
  label,
  title,
  titleId,
  children,
  tone = "light",
  className,
}: {
  index?: string;
  label: string;
  title: string;
  titleId?: string;
  children?: ReactNode;
  tone?: "light" | "dark";
  className?: string;
}) {
  const dark = tone === "dark";
  return (
    <div className={className}>
      <p
        className={cn(
          "label-mono mb-4 flex items-center gap-3",
          dark ? "text-navy-100" : "text-muted",
        )}
      >
        {index ? <span className={dark ? "text-white" : "text-navy-900"}>{index}</span> : null}
        <span
          aria-hidden="true"
          className={cn("h-px w-8", dark ? "bg-navy-300" : "bg-rule-strong")}
        />
        <span>{label}</span>
      </p>
      <h2 id={titleId} className={cn("display-lg max-w-[22ch]", dark && "text-white")}>
        {title}
      </h2>
      {children ? (
        <div className={cn("lede mt-5", dark ? "text-navy-100" : "text-muted")}>{children}</div>
      ) : null}
    </div>
  );
}
