import type { Metadata } from "next";
import { PolicyPage } from "@/components/sections/PolicyPage";

// noindex until real policy text is supplied.
export const metadata: Metadata = {
  title: "Shipping and returns",
  alternates: { canonical: "/shipping-returns" },
  robots: { index: false },
};

export default function ShippingReturnsPage() {
  return <PolicyPage title="Shipping and returns" crumb="Shipping and returns" />;
}
