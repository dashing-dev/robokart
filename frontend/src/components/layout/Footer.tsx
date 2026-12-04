import Link from "next/link";
import { footerGroups, legalNav } from "@/content/navigation";
import { organization } from "@/content/organization";
import { Container } from "@/components/ui/Container";
import { LogoLockup } from "./Logo";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer
      data-inert-when-nav-open
      className="border-t-4 border-navy-900 bg-white"
      aria-labelledby="footer-heading"
    >
      <h2 id="footer-heading" className="sr-only">
        Robokart Innovation Academy footer
      </h2>
      <Container className="py-14 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" aria-label="Robokart Innovation Academy, home" className="block w-fit">
              <LogoLockup />
            </Link>
            <address className="mt-6 space-y-1 text-[0.9375rem] not-italic text-muted">
              <p>{organization.address}</p>
              <p>
                <a
                  className="text-navy-900 underline underline-offset-4 hover:text-signal-strong"
                  href={organization.phoneHref}
                >
                  {organization.phone}
                </a>
              </p>
              <p>
                <a
                  className="text-navy-900 underline underline-offset-4 hover:text-signal-strong"
                  href={organization.emailHref}
                >
                  {organization.email}
                </a>
              </p>
              <p>Instagram and Facebook: {organization.socialHandle}</p>
            </address>
          </div>

          <nav aria-label="Footer" className="lg:col-span-8">
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
              {footerGroups.map((group) => (
                <div key={group.heading}>
                  <h3 className="label-mono mb-4 text-muted">{group.heading}</h3>
                  <ul className="space-y-1">
                    {group.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="inline-flex min-h-8 items-center text-[0.9375rem] text-navy-900 underline-offset-4 hover:text-signal-strong hover:underline"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </nav>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-rule pt-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {organization.name}
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {legalNav.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-8 items-center underline-offset-4 hover:text-signal-strong hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  );
}
