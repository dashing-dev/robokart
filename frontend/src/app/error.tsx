"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log to the console only. Never render error internals to visitors.
    console.error(error);
  }, [error]);

  return (
    <Container className="py-24 lg:py-32">
      <p className="label-mono text-muted">Something went wrong</p>
      <h1 className="display-xl mt-4 max-w-[16ch]">We hit a problem loading this page.</h1>
      <p className="lede mt-6 text-muted">Please try again. If it keeps happening, contact us.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => reset()}>Try again</Button>
        <Button href="/" variant="secondary">
          Back to the homepage
        </Button>
      </div>
    </Container>
  );
}
