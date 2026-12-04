import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <Container className="py-16">
      <div role="status" aria-live="polite">
        <span className="sr-only">Loading</span>
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-6 h-12 w-full max-w-xl" />
        <Skeleton className="mt-4 h-12 w-full max-w-md" />
        <Skeleton className="mt-8 h-24 w-full max-w-2xl" />
      </div>
    </Container>
  );
}
