"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/states/ErrorState";
import { loginHref } from "@/lib/auth/redirect";
import { cn } from "@/lib/cn";
import { useAuth } from "../auth/AuthProvider";

const LINKS = [
  { href: "/account", label: "Overview", exact: true },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/academy", label: "Academy" },
] as const;

/**
 * Guard + chrome for /account/*. Signed-out visitors are sent to /login and returned afterwards.
 * This is a convenience, not security: every /me/* endpoint enforces access on the backend.
 */
export function AccountShell({ children }: { children: ReactNode }) {
  const { session, signOut, retry } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (session.status === "anonymous") router.replace(loginHref(pathname || "/account"));
  }, [session.status, pathname, router]);

  if (session.status === "loading" || session.status === "anonymous") {
    return (
      <Container className="py-12">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="mt-6 h-40 w-full" />
        <span className="sr-only" role="status">
          Checking your session
        </span>
      </Container>
    );
  }
  if (session.status === "error") {
    return (
      <Container className="py-12">
        <ErrorState
          title="We couldn't check your sign-in."
          action={
            <Button variant="secondary" onClick={retry}>
              Try again
            </Button>
          }
        />
      </Container>
    );
  }

  return (
    <Container className="py-10 lg:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-4">
        <nav aria-label="Account sections">
          <ul className="flex gap-6">
            {LINKS.map((link) => {
              const active =
                "exact" in link ? pathname === link.href : pathname.startsWith(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-block border-b-2 py-2 text-[0.9375rem] font-medium",
                      active
                        ? "border-navy-900 text-navy-900"
                        : "border-transparent text-muted hover:text-navy-900",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Button
          variant="secondary"
          onClick={async () => {
            await signOut();
            router.replace("/");
          }}
        >
          Sign out
        </Button>
      </div>
      <div className="pt-10">{children}</div>
    </Container>
  );
}
