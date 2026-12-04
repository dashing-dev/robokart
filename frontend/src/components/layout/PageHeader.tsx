import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";

/** Standard page opening: breadcrumbs, mono eyebrow, one h1, optional lede and actions. */
export function PageHeader({
  breadcrumbs,
  eyebrow,
  title,
  children,
  actions,
}: {
  breadcrumbs: Crumb[];
  eyebrow?: string;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="border-b border-rule bg-white">
      <Container className="pt-6 pb-12 lg:pb-16">
        <Breadcrumbs items={breadcrumbs} />
        <div className="mt-10 max-w-4xl">
          {eyebrow ? (
            <p className="label-mono mb-4 flex items-center gap-3 text-muted">
              <span aria-hidden="true" className="h-px w-8 bg-rule-strong" />
              {eyebrow}
            </p>
          ) : null}
          <h1 className="display-xl max-w-[20ch]">{title}</h1>
          {children ? <div className="lede mt-6 text-muted">{children}</div> : null}
          {actions ? <div className="mt-8 flex flex-col gap-3 sm:flex-row">{actions}</div> : null}
        </div>
      </Container>
    </header>
  );
}
