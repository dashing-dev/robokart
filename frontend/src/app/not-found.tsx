import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <Container className="py-24 lg:py-32">
      <p className="label-mono text-muted">Error 404</p>
      <h1 className="display-xl mt-4 max-w-[14ch]">This page doesn&rsquo;t exist.</h1>
      <p className="lede mt-6 text-muted">
        The link may be out of date, or the page may not have been built yet.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button href="/" arrow>
          Back to the homepage
        </Button>
        <Button href="/contact" variant="secondary">
          Contact us
        </Button>
      </div>
    </Container>
  );
}
