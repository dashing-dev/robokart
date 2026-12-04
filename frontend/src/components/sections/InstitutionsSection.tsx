import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { institutions } from "@/content/home";

function ItemList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="font-display text-xl font-bold text-navy-900">{title}</h3>
      <ul className="mt-4 border-t border-navy-900">
        {items.map((item) => (
          <li key={item} className="border-b border-rule py-3 text-ink">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function InstitutionsSection() {
  return (
    <section aria-labelledby="institutions-title" className="bg-white py-14 lg:py-20">
      <Container>
        <SectionHeading
          index="04"
          label="Institutions"
          title={institutions.title}
          titleId="institutions-title"
        >
          <p>{institutions.lede}</p>
        </SectionHeading>

        <div className="mt-12 grid gap-12 md:grid-cols-2 lg:gap-20">
          <ItemList title={institutions.partnership.title} items={institutions.partnership.items} />
          <ItemList title={institutions.exhibition.title} items={institutions.exhibition.items} />
        </div>

        <p className="mt-10 max-w-[68ch] border-l-2 border-navy-900 pl-4 text-sm text-muted">
          {institutions.note}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button href={institutions.primary.href} arrow>
            {institutions.primary.label}
          </Button>
          <Button href={institutions.secondary.href} variant="secondary">
            {institutions.secondary.label}
          </Button>
        </div>
      </Container>
    </section>
  );
}
