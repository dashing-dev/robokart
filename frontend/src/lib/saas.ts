const STATUS_LABELS: Record<string, string> = {
  live: "Live",
  beta: "Beta",
  coming_soon: "Coming soon",
  discontinued: "Discontinued",
};

/** Status values (live | beta | coming_soon | discontinued) are from the brief §5.9. Unknown values pass through. */
export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

/**
 * Only http(s) URLs may be rendered as external links. Anything else (javascript:, data:, a
 * malformed string) is dropped, since these URLs come from editable backend content.
 */
export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
