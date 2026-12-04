import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { CheckoutView } from "@/components/shop/CheckoutView";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]}
        eyebrow="Checkout"
        title="Checkout"
      />
      <section className="bg-white py-10 lg:py-14">
        <Container>
          <AuthProvider>
            <CheckoutView />
          </AuthProvider>
        </Container>
      </section>
    </>
  );
}
