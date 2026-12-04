import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { contactCta } from "@/content/home";
import { organization } from "@/content/organization";

export function ContactCta() {
  return (
    <section
      aria-labelledby="contact-cta-title"
      className="on-dark bg-navy-900 py-14 text-white lg:py-20"
    >
      <Container className="grid gap-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <h2 id="contact-cta-title" className="display-lg max-w-[24ch] text-white">
            {contactCta.title}
          </h2>
          <p className="lede mt-5 text-navy-100">{contactCta.lede}</p>
          <div className="mt-8">
            <Button href={contactCta.primary.href} variant="inverse" size="lg" arrow>
              {contactCta.primary.label}
            </Button>
          </div>
        </div>
        <dl className="space-y-4 lg:col-span-4">
          <div>
            <dt className="label-mono text-navy-300">Visit</dt>
            <dd className="text-white">{organization.address}</dd>
          </div>
          <div>
            <dt className="label-mono text-navy-300">Phone</dt>
            <dd>
              <a className="text-white underline underline-offset-4" href={organization.phoneHref}>
                {organization.phone}
              </a>
            </dd>
          </div>
          <div>
            <dt className="label-mono text-navy-300">Email</dt>
            <dd>
              <a className="text-white underline underline-offset-4" href={organization.emailHref}>
                {organization.email}
              </a>
            </dd>
          </div>
        </dl>
      </Container>
    </section>
  );
}
