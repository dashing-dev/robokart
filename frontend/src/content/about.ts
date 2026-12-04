/**
 * About page copy.
 *
 * PROVENANCE: organisation description and the "across the organisation" list come from the
 * Build Brief (§1, §2). Leadership names and titles are listed in the brief header.
 *
 * NEEDS CONFIRMATION by the Robokart team before launch:
 *  - Whether each person is happy to be listed publicly, and the exact titles.
 *  - Photographs and short bios (none supplied, so none shown).
 *  - Approved organisation figures (schools reached, students trained, etc.). These are NOT
 *    published here. They must arrive via /site/settings/ flagged as approved (API_CONTRACT R5).
 */

export const aboutIntro = {
  lede: "Robokart Innovation Academy teaches practical technology, supplies components to build with, and develops hardware and software with schools, colleges and clients, from Imadol, Lalitpur, Nepal.",
  approach:
    "Learning follows one path: Learn, Build, Test, Innovate, Compete, Lead. It is project-based and hands-on, from Grade 3 through undergraduate level and for working professionals.",
};

export const whatWeDo = [
  { title: "Teach", body: "Practical technology and engineering education." },
  {
    title: "Supply",
    body: "Robotics and electronics components for students, makers and engineers.",
  },
  { title: "Research and prototype", body: "Applied research and prototype development." },
  {
    title: "Build solutions",
    body: "Hardware, software and institutional solutions, and student and institutional projects.",
  },
  {
    title: "Organise events",
    body: "Technical events, run by Robokart or for other organisations.",
  },
  { title: "Make software", body: "Software products, each with its own status and link." },
  {
    title: "Connect the community",
    body: "A curated hub of robotics events and opportunities for Nepal and beyond.",
  },
];

export interface Person {
  name: string;
  title: string;
}

export const leadership: Person[] = [
  { name: "Er. Raj Kumar Chaurasiya", title: "Founder and Managing Director" },
  { name: "Diwas Khanal", title: "Chief Executive Officer" },
  { name: "Anuj Chaudhary", title: "Chief Technology Officer" },
  { name: "Sanjay Bhandari", title: "Robotics Mentor" },
  { name: "Shubham Hamal", title: "Technical Sports Mentor" },
];
