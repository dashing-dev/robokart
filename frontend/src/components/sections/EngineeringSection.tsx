import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { engineering } from "@/content/home";

export function EngineeringSection() {
  return (
    <section aria-labelledby="engineering-title" className="bg-soft py-14 lg:py-20">
      <Container>
        <SectionHeading
          index="03"
          label="Engineering"
          title={engineering.title}
          titleId="engineering-title"
        >
          <p>{engineering.lede}</p>
        </SectionHeading>

        <div className="mt-12 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h3 className="label-mono mb-3 text-muted">Services</h3>
            <ul className="border-t border-navy-900 bg-white">
              {engineering.services.map((service, i) => (
                <li
                  key={service}
                  className="flex gap-4 border-b border-rule px-4 py-3.5 font-medium text-navy-900"
                >
                  <span className="label-mono pt-1 text-muted">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {service}
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <Button href="/contact?type=project" arrow>
                Discuss a project
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <h3 className="label-mono mb-3 text-muted">{engineering.researchTitle}</h3>
            <ul className="border-t border-navy-900">
              {engineering.research.map((item) => (
                <li
                  key={item}
                  className="border-b border-rule-strong py-4 font-display text-lg font-semibold text-navy-900"
                >
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 max-w-[48ch] text-sm text-muted">{engineering.researchNote}</p>
          </div>
        </div>
      </Container>
    </section>
  );
}
