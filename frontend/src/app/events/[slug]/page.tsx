import { notFound, permanentRedirect } from "next/navigation";
import { isValidSlug } from "@/lib/shop/query";

/** /events/management is a separate static route; any other slug is a community event. */
export default async function EventSlugRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  permanentRedirect(`/community/events/${slug}`);
}
