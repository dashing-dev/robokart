// Shared API shapes. Source: shared brief Part C §11 [BRIEF]. Types are hand-written until the
// backend publishes an OpenAPI schema; then they are generated and these are deleted.

/** Paginated list envelope. */
export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface MediaImage {
  url: string;
  alt: string;
}

/** Money is always a decimal string (e.g. "650.00"). Never convert to float for arithmetic. */
export type MoneyString = string;
