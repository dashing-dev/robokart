import Link from "next/link";
import { controlClass } from "@/components/forms/fields";
import { Button } from "@/components/ui/Button";
import { categoryLabel } from "@/lib/community/listing";
import type { CommunityParams } from "@/lib/community/filter";

/** Plain GET form: works without JavaScript and keeps filters in the URL. */
function FilterSelect({
  id,
  name,
  label,
  value,
  options,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  // Uncontrolled so this stays a Server Component (no event handlers).
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-semibold text-navy-900">
        {label}
      </label>
      <select id={id} name={name} defaultValue={value} className={controlClass}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ListingFilters({
  action,
  params,
  categories,
}: {
  action: string;
  params: CommunityParams;
  categories: string[];
}) {
  return (
    <form
      method="get"
      action={action}
      aria-label="Filter listings"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
    >
      <FilterSelect
        id="f-when"
        name="when"
        label="Showing"
        value={params.when}
        options={[
          { value: "upcoming", label: "Upcoming" },
          { value: "past", label: "Past" },
        ]}
      />
      <FilterSelect
        id="f-scope"
        name="scope"
        label="Where"
        value={params.scope}
        options={[
          { value: "", label: "Nepal and international" },
          { value: "national", label: "Nepal" },
          { value: "international", label: "International" },
        ]}
      />
      <FilterSelect
        id="f-category"
        name="category"
        label="Category"
        value={params.category}
        options={[
          { value: "", label: "All categories" },
          ...categories.map((c) => ({ value: c, label: categoryLabel(c) })),
        ]}
      />
      <FilterSelect
        id="f-mode"
        name="mode"
        label="Format"
        value={params.mode}
        options={[
          { value: "", label: "Online and in person" },
          { value: "physical", label: "In person" },
          { value: "online", label: "Online" },
        ]}
      />
      <div className="flex items-center gap-4">
        <Button type="submit">Apply</Button>
        <Link href={action} className="text-[0.9375rem] text-navy-900 underline underline-offset-4">
          Reset
        </Link>
      </div>
    </form>
  );
}
