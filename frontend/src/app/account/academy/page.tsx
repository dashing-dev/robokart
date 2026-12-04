import type { Metadata } from "next";
import { AcademyView } from "@/components/account/AcademyView";

export const metadata: Metadata = { title: "Academy" };

export default function AcademyPage() {
  return <AcademyView />;
}
