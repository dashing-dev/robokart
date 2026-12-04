import type { ReactNode } from "react";

/** Inline error for a section whose data could not be loaded. The rest of the page still renders. */
export function ErrorState({
  title = "We couldn't load this right now.",
  children,
  action,
}: {
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div role="status" className="border border-signal bg-signal-tint p-6">
      <p className="font-display text-lg font-semibold text-navy-900">{title}</p>
      <div className="mt-2 max-w-[56ch] text-ink">
        {children ?? "Please refresh the page or try again in a few minutes."}
      </div>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
