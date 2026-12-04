/**
 * Homepage copy.
 *
 * PROVENANCE: every statement below is derived from the supplied Build Brief (Parts A and B,
 * which summarise the Institutional Partnership and Exhibition proposals). Nothing here is a
 * statistic, price, testimonial, partner or achievement.
 *
 * NEEDS CONFIRMATION by the Robokart team before launch:
 *  - Hero and section wording.
 *  - The "approximately 80% hands-on" figure is intentionally NOT published here.
 *  - Program areas and format lengths (taken from the proposal).
 *  - Research directions (taken from the proposal; must stay framed as R&D, not products).
 * Approved organisation figures (schools reached, students trained, ...) are intentionally absent:
 * they must arrive via /site/settings/ flagged as approved (API_CONTRACT R5).
 */

export const hero = {
  title: "Build real technology. Not just theory.",
  lede: "Robokart Innovation Academy teaches practical robotics, electronics, drones and AI, supplies the components to build with, and develops hardware and software with schools, colleges and clients.",
  primary: { label: "Explore courses", href: "/academy/programs" },
  secondary: { label: "Shop components", href: "/shop" },
};

export interface Path {
  index: string;
  title: string;
  description: string;
  href: string;
  cta: string;
}

export const paths: Path[] = [
  {
    index: "01",
    title: "Learn",
    description:
      "Courses and workshops in robotics, electronics, IoT, AI, programming, aviation and more.",
    href: "/academy/programs",
    cta: "Explore the academy",
  },
  {
    index: "02",
    title: "Shop",
    description: "Robotics and electronics components for students, makers and engineers.",
    href: "/shop",
    cta: "Shop components",
  },
  {
    index: "03",
    title: "Partner",
    description: "Training, clubs, projects, exhibitions and mentorship for schools and colleges.",
    href: "/academy/partnerships",
    cta: "Partner with us",
  },
  {
    index: "04",
    title: "Build with us",
    description: "Hardware, software, IoT and PCB development, prototypes, and project guidance.",
    href: "/engineering",
    cta: "Discuss a project",
  },
  {
    index: "05",
    title: "Community",
    description: "Robotics events, competitions and opportunities from Nepal and abroad.",
    href: "/community",
    cta: "Explore the community",
  },
];

export const learningModel = {
  title: "How we teach",
  lede: "Learning is project-based and hands-on. Programs run as workshops, short programs and longer courses for learners from Grade 3 through undergraduate level, and for working professionals.",
  steps: ["Learn", "Build", "Test", "Innovate", "Compete", "Lead"],
};

export const programAreas = [
  "Robotics and engineering",
  "Electronics and PCB design",
  "IoT and smart systems",
  "AI and machine learning",
  "Programming and software",
  "Aviation and aeromodelling",
  "Satellite technology",
  "Technical sports",
];

export const engineering = {
  title: "Engineering and R&D",
  lede: "Beyond teaching, Robokart works on custom hardware and software, prototypes and applied research.",
  services: [
    "Custom hardware and embedded systems",
    "Software development and web applications",
    "IoT, automation and electronics solutions",
    "PCB design and prototyping",
    "Research and prototype development",
    "Student and institutional project guidance",
    "Technical consultation",
  ],
  researchTitle: "Research directions",
  research: [
    "Disaster-response electric shallow-water airboat",
    "Early-warning systems",
    "UAV and VTOL development",
  ],
  researchNote:
    "These are research and development directions, not finished products or deployed systems.",
};

export const institutions = {
  title: "Schools, colleges and exhibitions",
  lede: "Robokart works with institutions on training, clubs, projects and competitions, and can run science, robotics and innovation exhibitions.",
  partnership: {
    title: "Institutional partnerships",
    items: [
      "Training and technology clubs",
      "Student projects and competitions",
      "Research and development",
      "Teacher development",
      "Lab setup support",
      "Mentorship",
    ],
  },
  exhibition: {
    title: "Science, Robotics and Innovation Exhibitions",
    items: [
      "Student-selected projects",
      "Professional academy demonstrations",
      "Live showcases and visitor engagement",
      "Setup, mentoring and documentation support",
    ],
  },
  note: "Flight, water and large-machine demonstrations depend on safety, venue suitability and the required permissions. Pricing depends on project selection, student count, duration, venue and requirements.",
  primary: { label: "Request a quotation", href: "/contact?type=exhibition" },
  secondary: { label: "Partnership details", href: "/academy/partnerships" },
};

export const contactCta = {
  title: "Tell us what you want to build, learn or organise.",
  lede: "Course enquiries, school partnerships, exhibitions, event management and project development all start with a short message.",
  primary: { label: "Send an enquiry", href: "/contact" },
};
