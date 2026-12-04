import type { Metadata } from "next";
import { PolicyPage } from "@/components/sections/PolicyPage";

// noindex until real policy text is supplied.
export const metadata: Metadata = {
  title: "Terms",
  alternates: { canonical: "/terms" },
  robots: { index: false },
};

export default function TermsPage() {
  return <PolicyPage title="Terms" crumb="Terms" />;
}
