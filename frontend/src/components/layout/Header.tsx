"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { headerCta, primaryNav } from "@/content/navigation";
import { organization } from "@/content/organization";
import { cn } from "@/lib/cn";
import { useCart } from "@/lib/cart/useCart";
import { HomeLogoLink } from "./Logo";

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function CartIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      <path d="M3 4h3l2.2 11h10.3L20.5 7H7" />
      <circle cx="9.5" cy="19.5" r="1.25" />
      <circle cx="17.5" cy="19.5" r="1.25" />
    </svg>
  );
}

function AccountIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </svg>
  );
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
    >
      {open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 7h18M3 12h18M3 17h18" />}
    </svg>
  );
}

export function Header() {
  const pathname = usePathname();
  const { count: cartCount } = useCart();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  // Close the mobile menu after navigation.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // While open: lock scroll, make page content inert (keyboard/screen-reader focus stays in the
  // header + menu), close on Escape, move focus into the panel; restore focus on close.
  useEffect(() => {
    const inertTargets = document.querySelectorAll<HTMLElement>("[data-inert-when-nav-open]");
    if (open) {
      document.body.style.overflow = "hidden";
      inertTargets.forEach((el) => el.setAttribute("inert", ""));
      panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();
      wasOpen.current = true;
      const onKey = (event: KeyboardEvent) => {
        if (event.key === "Escape") setOpen(false);
      };
      document.addEventListener("keydown", onKey);
      return () => {
        document.removeEventListener("keydown", onKey);
        document.body.style.overflow = "";
        inertTargets.forEach((el) => el.removeAttribute("inert"));
      };
    }
    if (wasOpen.current) {
      toggleRef.current?.focus();
      wasOpen.current = false;
    }
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-white">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-6 px-4 sm:px-6 lg:h-[72px] lg:px-10">
        <HomeLogoLink priority />

        <nav aria-label="Primary" className="ml-4 hidden lg:block">
          <ul className="flex items-center gap-1">
            {primaryNav.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative inline-flex min-h-11 items-center px-3 text-[0.9375rem] font-medium text-navy-900",
                      "hover:text-signal-strong",
                      active &&
                        "after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:bg-signal",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Button href={headerCta.href} className="hidden md:inline-flex">
            {headerCta.label}
          </Button>
          <Link
            href="/account"
            aria-label="Account"
            className="inline-flex size-11 items-center justify-center text-navy-900 hover:text-signal-strong"
          >
            <AccountIcon />
          </Link>
          <Link
            href="/cart"
            aria-label={
              cartCount > 0
                ? `Shopping cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`
                : "Shopping cart"
            }
            className="relative inline-flex size-11 items-center justify-center text-navy-900 hover:text-signal-strong"
          >
            <CartIcon />
            {cartCount > 0 ? (
              <span
                aria-hidden="true"
                className="label-mono absolute top-1 right-0 inline-flex min-w-5 items-center justify-center rounded-full bg-navy-900 px-1 text-[0.6875rem] leading-5 text-white"
              >
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            ) : null}
          </Link>
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex size-11 items-center justify-center text-navy-900 lg:hidden"
          >
            <MenuIcon open={open} />
          </button>
        </div>
      </div>

      {/* Mobile navigation: a deliberate full-height panel, not a squeezed desktop menu. */}
      <div
        id="mobile-nav"
        ref={panelRef}
        hidden={!open}
        className="fixed inset-x-0 top-16 bottom-0 overflow-y-auto border-t border-rule bg-white lg:hidden"
      >
        <nav aria-label="Primary mobile" className="mx-auto max-w-7xl px-4 pt-2 pb-10 sm:px-6">
          <ul>
            {primaryNav.map((item, i) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href} className="border-b border-rule">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className="flex min-h-14 items-center justify-between py-3 font-display text-2xl font-semibold text-navy-900"
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="label-mono text-muted">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {item.label}
                    </span>
                    {active ? <span className="label-mono text-signal-strong">Current</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-8 flex flex-col gap-3">
            <Button href={headerCta.href} size="lg">
              {headerCta.label}
            </Button>
            <Button href="/shop" variant="secondary" size="lg">
              Shop components
            </Button>
            <Button href="/account" variant="ghost" size="lg">
              Sign in or view account
            </Button>
          </div>
          <dl className="mt-10 space-y-3 text-[0.9375rem]">
            <div>
              <dt className="label-mono text-muted">Phone</dt>
              <dd>
                <a
                  className="font-medium text-navy-900 underline-offset-4 hover:underline"
                  href={organization.phoneHref}
                >
                  {organization.phone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="label-mono text-muted">Email</dt>
              <dd>
                <a
                  className="font-medium text-navy-900 underline-offset-4 hover:underline"
                  href={organization.emailHref}
                >
                  {organization.email}
                </a>
              </dd>
            </div>
          </dl>
        </nav>
      </div>
    </header>
  );
}
