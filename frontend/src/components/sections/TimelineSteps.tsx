export interface Step {
  title: string;
  detail?: string;
}

/** Numbered vertical sequence with a continuous rule. Used for real, ordered processes only. */
export function TimelineSteps({ steps }: { steps: Step[] }) {
  return (
    <ol className="border-t-2 border-navy-900">
      {steps.map((step, i) => (
        <li
          key={step.title}
          className="grid grid-cols-[3rem_1fr] gap-x-4 border-b border-rule py-5 sm:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1.4fr)] sm:gap-x-8"
        >
          <span className="label-mono pt-1.5 text-muted">{String(i + 1).padStart(2, "0")}</span>
          <span className="font-display text-xl font-bold text-navy-900">{step.title}</span>
          {step.detail ? (
            <span className="col-start-2 mt-1 text-muted sm:col-start-3 sm:mt-0 sm:pt-1">
              {step.detail}
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
