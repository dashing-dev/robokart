import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * Logo files are CROPS of the supplied robokart_logo.jpg (no redraw, no recolour, no filters).
 * The JPG has a near-white background, so it must only sit on pure white surfaces.
 * TODO(assets): replace with the vector / transparent version when supplied.
 */
export function Wordmark({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/brand/robokart-wordmark.jpg"
      alt="Robokart"
      width={1185}
      height={230}
      priority={priority}
      sizes="(min-width: 1024px) 168px, 132px"
      className={cn("h-auto w-[132px] lg:w-[168px]", className)}
    />
  );
}

export function LogoLockup({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/robokart-logo-full.jpg"
      alt="Robokart Innovation Academy: robotics, drones, aviation, AI, STEM"
      width={1200}
      height={440}
      sizes="(min-width: 1024px) 320px, 260px"
      className={cn("h-auto w-[260px] lg:w-[320px]", className)}
    />
  );
}

export function HomeLogoLink({ priority }: { priority?: boolean }) {
  return (
    <Link href="/" aria-label="Robokart Innovation Academy, home" className="block shrink-0">
      <Wordmark priority={priority} />
    </Link>
  );
}
