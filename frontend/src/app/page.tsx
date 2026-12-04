import { CommunitySection } from "@/components/sections/CommunitySection";
import { ContactCta } from "@/components/sections/ContactCta";
import { EngineeringSection } from "@/components/sections/EngineeringSection";
import { Hero } from "@/components/sections/Hero";
import { InstitutionsSection } from "@/components/sections/InstitutionsSection";
import { LearningModel } from "@/components/sections/LearningModel";
import { PathsIndex } from "@/components/sections/PathsIndex";
import { ProgramsSection } from "@/components/sections/ProgramsSection";
import { SoftwareSection } from "@/components/sections/SoftwareSection";
import { listEvents } from "@/lib/api/repositories/events";
import { listPrograms } from "@/lib/api/repositories/programs";
import { listSaasProducts } from "@/lib/api/repositories/saas";

export default async function HomePage() {
  // Independent requests run in parallel. Each failure degrades only its own section.
  const [programs, events, products] = await Promise.all([
    listPrograms(),
    listEvents(),
    listSaasProducts(),
  ]);

  // Credibility strip (approved organisation figures) is intentionally not rendered yet:
  // figures must come from /site/settings/ flagged as approved (API_CONTRACT R5).

  return (
    <>
      <Hero />
      <PathsIndex />
      <LearningModel />
      <ProgramsSection programs={programs} />
      <EngineeringSection />
      <InstitutionsSection />
      <CommunitySection events={events} />
      <SoftwareSection products={products} />
      <ContactCta />
    </>
  );
}
