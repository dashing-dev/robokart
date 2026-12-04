import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ImagePlaceholder } from "@/components/states/ImagePlaceholder";
import { hero } from "@/content/home";
import { organization } from "@/content/organization";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="bg-white">
      <Container className="grid gap-10 pt-10 pb-14 lg:grid-cols-12 lg:gap-12 lg:pt-16 lg:pb-20">
        <div className="lg:col-span-7">
          <p className="label-mono reveal mb-6 flex items-center gap-3 text-muted">
            <span aria-hidden="true" className="h-px w-8 bg-rule-strong" />
            {organization.address}
          </p>
          <h1 id="hero-title" className="display-xl reveal reveal-delay-1 max-w-[16ch]">
            {hero.title}
          </h1>
          <p className="lede reveal reveal-delay-2 mt-6 text-muted">{hero.lede}</p>
          <div className="reveal reveal-delay-2 mt-8 flex flex-col gap-3 sm:flex-row">
            <Button href={hero.primary.href} size="lg" arrow>
              {hero.primary.label}
            </Button>
            <Button href={hero.secondary.href} size="lg" variant="secondary">
              {hero.secondary.label}
            </Button>
          </div>
        </div>

        <div className="reveal reveal-delay-1 lg:col-span-5">
          <ImagePlaceholder
            ratio="aspect-[4/5] sm:aspect-[4/3] lg:aspect-[4/5]"
            asset="students building and testing a robot or drone in the Robokart lab (4:5, real photograph, alt text required)"
          />
        </div>
      </Container>
      <div className="border-y border-rule">
        <Container>
          <p className="label-mono py-3 text-muted">{organization.tagline}</p>
        </Container>
      </div>
    </section>
  );
}
