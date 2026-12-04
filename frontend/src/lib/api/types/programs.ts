import type { MediaImage } from "./common";

// UNVERIFIED: shape taken from the illustrative example in the brief (§15) [EXAMPLE].
// Not assumed (requested in API_CONTRACT R10): learning outcomes, category, format, prerequisites, fees.
export interface Program {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  audience: string[];
  duration: string;
  delivery_modes: string[];
  status: string;
  cover_image: MediaImage | null;
  enrollment_cta: string;
}
