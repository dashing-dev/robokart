import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { SubmissionForm } from "@/components/community/SubmissionForm";
import { EmptyState } from "@/components/states/EmptyState";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { COMMUNITY_SUBMISSIONS_ENABLED } from "@/lib/config/env";

export const metadata: Metadata = {
  title: "Suggest an event or opportunity",
  alternates: { canonical: "/community/submit" },
  robots: { index: COMMUNITY_SUBMISSIONS_ENABLED },
};

export default function SubmitPage() {
  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Community", href: "/community" }, { label: "Suggest an entry" }]}
        eyebrow="Nepali Robotics Community"
        title="Suggest an event or opportunity."
      >
        <p>
          Suggestions are reviewed by our editors before anything is published. Nothing you send
          appears on the site automatically.
        </p>
      </PageHeader>
      <section aria-label="Submission form" className="bg-white py-10 lg:py-14">
        <Container>
          {COMMUNITY_SUBMISSIONS_ENABLED ? (
            <SubmissionForm />
          ) : (
            <EmptyState
              title="Suggestions are not open yet."
              action={
                <Button href="/contact" variant="secondary">
                  Contact us instead
                </Button>
              }
            >
              For now, please tell us about an event or opportunity through the contact page.
            </EmptyState>
          )}
        </Container>
      </section>
    </>
  );
}
