import type { Metadata } from "next";
import { PolicyPage } from "@/components/sections/PolicyPage";

// noindex until real policy text is supplied.
export const metadata: Metadata = {
  title: "Privacy policy",
  alternates: { canonical: "/privacy" },
  robots: { index: false },
};

export default function PrivacyPage() {
  return <PolicyPage title="Privacy policy" crumb="Privacy" />;
}
