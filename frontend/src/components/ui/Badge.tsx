import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Small mono status/category label. Meaning is always in the text, never colour alone. */
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "signal";
}) {
  return (
    <span
      className={cn(
        "label-mono inline-flex items-center rounded-[2px] border px-2 py-1",
        tone === "signal" ? "border-signal text-signal-strong" : "border-rule-strong text-navy-900",
      )}
    >
      {children}
    </span>
  );
}
