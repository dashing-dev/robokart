import { permanentRedirect } from "next/navigation";

/** The community events list lives at /community/events. Kept so old and shared links still work. */
export default function EventsRedirect() {
  permanentRedirect("/community/events");
}
