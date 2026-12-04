import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { LoginForm } from "@/components/auth/LoginForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const next = (await searchParams).next;
  return (
    <>
      <PageHeader breadcrumbs={[{ label: "Sign in" }]} eyebrow="Account" title="Sign in." />
      <section className="bg-white py-10 lg:py-14">
        <Container>
          <AuthProvider>
            <LoginForm next={Array.isArray(next) ? next[0] : next} />
          </AuthProvider>
        </Container>
      </section>
    </>
  );
}
