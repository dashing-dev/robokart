import Link from "next/link";
import { ArrowIcon } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import type { Program } from "@/lib/api/types/programs";

/** One program in a ruled list. Shows only fields the API returns. No fees or schedules. */
export function ProgramRow({ program }: { program: Program }) {
  return (
    <li className="border-b border-rule">
      <Link
        href={`/academy/programs/${program.slug}`}
        className="group block py-5 hover:bg-soft sm:px-3"
      >
        <span className="flex items-start justify-between gap-4">
          <span className="font-display text-xl font-bold text-navy-900">{program.title}</span>
          <ArrowIcon className="mt-2 shrink-0 text-navy-900 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
        </span>
        <span className="mt-1 block max-w-[60ch] text-muted">{program.summary}</span>
        <span className="mt-3 flex flex-wrap gap-2">
          {program.duration ? <Badge>{program.duration}</Badge> : null}
          {program.audience.map((a) => (
            <Badge key={a}>{a}</Badge>
          ))}
        </span>
      </Link>
    </li>
  );
}
