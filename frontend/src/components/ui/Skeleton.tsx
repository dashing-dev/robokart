import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-[2px] bg-soft motion-reduce:animate-none", className)}
    />
  );
}
