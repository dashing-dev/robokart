import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/cn";

const TABS = [
  { key: "events", label: "Events", href: "/community/events" },
  { key: "opportunities", label: "Opportunities", href: "/community/opportunities" },
  { key: "articles", label: "News and articles", href: "/community/articles" },
] as const;

export type CommunityTab = (typeof TABS)[number]["key"];

/** Section navigation inside the community hub. */
export function CommunityTabs({ current }: { current: CommunityTab }) {
  return (
    <nav aria-label="Community sections" className="border-b border-rule bg-white">
      <Container>
        <ul className="flex gap-6 overflow-x-auto">
          {TABS.map((tab) => (
            <li key={tab.key}>
              <Link
                href={tab.href}
                aria-current={tab.key === current ? "page" : undefined}
                className={cn(
                  "block whitespace-nowrap border-b-2 py-4 text-[0.9375rem] font-medium",
                  tab.key === current
                    ? "border-navy-900 text-navy-900"
                    : "border-transparent text-muted hover:text-navy-900",
                )}
              >
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </nav>
  );
}
