"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { humanize } from "@/lib/account/labels";

const SECTIONS = [
  {
    href: "/account/orders",
    title: "Orders",
    body: "Orders you placed with Robokart, with prices as they were when you ordered.",
  },
  { href: "/account/academy", title: "Academy", body: "Your enrolments, batches and attendance." },
] as const;

export function AccountOverview() {
  const { session } = useAuth();
  if (session.status !== "authenticated") return null;
  const { user } = session;
  return (
    <>
      <h1 className="display-xl max-w-[20ch]">Your account</h1>
      <dl className="mt-8 max-w-xl border-t-2 border-navy-900 bg-soft">
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-rule px-4 py-3">
          <dt className="text-muted">Name</dt>
          <dd className="font-medium text-navy-900">{user.display_name}</dd>
        </div>
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-rule px-4 py-3">
          <dt className="text-muted">Email</dt>
          <dd className="font-medium break-all text-navy-900">{user.email}</dd>
        </div>
        {user.roles.length > 0 ? (
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-rule px-4 py-3">
            <dt className="text-muted">Account type</dt>
            <dd className="font-medium text-navy-900">{user.roles.map(humanize).join(", ")}</dd>
          </div>
        ) : null}
      </dl>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <li key={s.href} className="border border-rule p-5">
            <Link
              href={s.href}
              className="font-display text-xl font-bold text-navy-900 hover:underline"
            >
              {s.title}
            </Link>
            <p className="mt-2 text-muted">{s.body}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
