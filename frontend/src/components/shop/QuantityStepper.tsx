"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Quantity control: − / number / +. The min and max are UX limits only (the backend re-checks stock).
 * While typing, the raw text is kept in `draft`; it is committed when it forms a valid number.
 */
export function QuantityStepper({
  id,
  label,
  value,
  onChange,
  min = 1,
  max,
  className,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max: number;
  className?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const step = (delta: number) => {
    setDraft(null);
    onChange(clamp(value + delta));
  };

  const buttonClass =
    "inline-flex size-11 items-center justify-center border border-rule-strong bg-white text-xl text-navy-900 hover:bg-soft disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className={cn("inline-flex", className)} role="group" aria-label={label}>
      <button
        type="button"
        className={cn(buttonClass, "rounded-l-[2px]")}
        aria-label={`Decrease ${label.toLowerCase()}`}
        onClick={() => step(-1)}
        disabled={value <= min}
      >
        <span aria-hidden="true">−</span>
      </button>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        aria-label={label}
        value={draft ?? String(value)}
        onChange={(event) => {
          const text = event.target.value;
          if (!/^\d{0,3}$/.test(text)) return;
          setDraft(text);
          if (text !== "") onChange(clamp(Number.parseInt(text, 10)));
        }}
        onBlur={() => setDraft(null)}
        className="h-11 w-16 border-y border-rule-strong bg-white text-center font-mono text-base text-ink"
      />
      <button
        type="button"
        className={cn(buttonClass, "rounded-r-[2px]")}
        aria-label={`Increase ${label.toLowerCase()}`}
        onClick={() => step(1)}
        disabled={value >= max}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
