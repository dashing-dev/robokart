import type { MediaImage } from "./common";

// UNVERIFIED: the brief lists the fields a SaaS entry should support (§5.9) but gives no payload.
// Only id/name/slug are required here; everything else is optional until the backend publishes a schema.
export interface SaasProduct {
  id: string;
  name: string;
  slug: string;
  short_description?: string;
  status?: string; // live | beta | coming_soon | discontinued (values unconfirmed)
  logo?: MediaImage | null;
  demo_url?: string | null;
}
