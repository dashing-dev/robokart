import type { ReactNode } from "react";

/** Honest empty state: says what is missing, never fills the gap with fake content. */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="border border-dashed border-rule-strong bg-soft/60 p-6">
      <p className="font-display text-lg font-semibold text-navy-900">{title}</p>
      {children ? <div className="mt-2 max-w-[56ch] text-muted">{children}</div> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
