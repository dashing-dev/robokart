import { isMockMode } from "@/lib/config/env";

/**
 * Persistent notice while the app runs against development fixture data.
 * Renders nothing in normal (real API) mode. Production builds refuse mock mode entirely.
 */
export function FixtureBanner() {
  if (!isMockMode) return null;
  return (
    <div
      role="status"
      className="border-b border-signal bg-signal-tint px-4 py-2 text-center text-sm text-ink"
    >
      <strong className="font-semibold">Development fixture data.</strong> Entries marked
      &ldquo;[Fixture]&rdquo; are placeholders, not real Robokart programs, events or products.
    </div>
  );
}
