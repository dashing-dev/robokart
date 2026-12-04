import Link from "next/link";
import { ArrowIcon } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { paths } from "@/content/home";

/** The five ways into the platform, set as a ruled index (not a grid of identical cards). */
export function PathsIndex() {
  return (
    <section aria-labelledby="paths-title" className="bg-white py-14 lg:py-20">
      <Container>
        <h2 id="paths-title" className="label-mono mb-6 text-muted">
          Where would you like to start?
        </h2>
        <ul className="border-t-2 border-navy-900">
          {paths.map((path) => (
            <li key={path.href} className="border-b border-rule">
              <Link
                href={path.href}
                className="group grid grid-cols-[2.5rem_1fr_auto] items-start gap-x-4 gap-y-1 py-6 hover:bg-soft sm:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:items-center sm:gap-x-8 sm:px-3 sm:py-7"
              >
                <span className="label-mono pt-2 text-muted sm:pt-0">{path.index}</span>
                <span className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
                  {path.title}
                </span>
                <span className="order-last col-span-3 col-start-1 text-muted sm:order-none sm:col-span-1 sm:col-start-auto sm:max-w-[48ch]">
                  {path.description}
                </span>
                <span className="flex items-center gap-2 pt-1.5 text-sm font-semibold text-navy-900 sm:pt-0">
                  <span className="sr-only sm:not-sr-only">{path.cta}</span>
                  <ArrowIcon className="transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transition-none" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
