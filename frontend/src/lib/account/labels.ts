/** Display-only helpers. Status and role values are backend-defined and not all are confirmed. */
export function humanize(value: string): string {
  const text = value.trim().replace(/[_-]+/g, " ");
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

/** An order id used in a URL path must be a plain token (it is also URL-encoded when requested). */
export function isValidId(value: string): boolean {
  return /^[A-Za-z0-9_-]{1,100}$/.test(value);
}
