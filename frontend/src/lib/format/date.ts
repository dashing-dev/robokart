const TZ = "Asia/Kathmandu";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TZ,
});

/** "15 Jan 2027" (displayed in Nepal time until the API supplies an event timezone, see R7). */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return dateFormatter.format(date);
}

/** "15 Jan 2027" or "15 Jan 2027 – 16 Jan 2027" when the end date differs. */
export function formatDateRange(startIso: string, endIso?: string | null): string {
  const start = formatDate(startIso);
  if (!endIso) return start;
  const end = formatDate(endIso);
  return start === end ? start : `${start} – ${end}`;
}
