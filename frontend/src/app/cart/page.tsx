import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { CartView } from "@/components/shop/CartView";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default function CartPage() {
  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Shop", href: "/shop" }, { label: "Cart" }]}
        eyebrow="Cart"
        title="Your cart"
      />
      <section className="bg-white py-10 lg:py-14">
        <Container>
          <CartView />
        </Container>
      </section>
    </>
  );
}
