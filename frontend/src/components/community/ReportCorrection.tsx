import { organization } from "@/content/organization";

/** Editorial-integrity note with the report/correction contact (brief §5.8). */
export function ReportCorrection({ subject }: { subject: string }) {
  const href = `${organization.emailHref}?subject=${encodeURIComponent(`Correction: ${subject}`)}`;
  return (
    <p className="text-sm text-muted">
      Robokart curates this information and does not organise third-party events. Always check the
      official source before you plan or register. Spotted a mistake or an out-of-date entry?{" "}
      <a href={href} className="font-medium text-navy-900 underline underline-offset-4">
        Report a correction
      </a>
      .
    </p>
  );
}
