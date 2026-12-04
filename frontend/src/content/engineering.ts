/**
 * Engineering, R&D, project-services and event-management copy.
 *
 * PROVENANCE: service categories come from the Build Brief §5.6; research directions from §2;
 * event-management positioning from §5.7. Descriptions are deliberately generic category
 * descriptions. No prices, timelines, outcomes, clients or past projects appear.
 *
 * NEEDS CONFIRMATION by the Robokart team before launch:
 *  - Each service summary.
 *  - The four "ways of working" definitions (brief §5.6 asks the site to distinguish mentoring,
 *    collaboration, prototyping and contracted development; the definitions here are drafts).
 *  - The authorship and academic-outcome wording.
 *  - Real project write-ups, photographs and permission to publish research work.
 */

import type { InquiryType } from "@/lib/api/types/inquiries";

export interface ServiceItem {
  id: string;
  title: string;
  summary: string;
  inquiryType: InquiryType;
  /** Short alias used in `/contact?type=` links. */
  contactType: "project" | "solution";
}

export const services: ServiceItem[] = [
  {
    id: "academic-projects",
    title: "Student final-year and academic project guidance",
    summary: "Guidance for students planning and building a technology project for their studies.",
    inquiryType: "project_development",
    contactType: "project",
  },
  {
    id: "institutional-projects",
    title: "School and college projects",
    summary: "Projects developed with or for a school, college or other institution.",
    inquiryType: "project_development",
    contactType: "project",
  },
  {
    id: "hardware-embedded",
    title: "Custom hardware and embedded systems",
    summary: "Hardware and embedded systems designed around a specific need.",
    inquiryType: "hardware_software_solution",
    contactType: "solution",
  },
  {
    id: "software-web",
    title: "Software development and web applications",
    summary: "Software and web applications built to an agreed brief.",
    inquiryType: "hardware_software_solution",
    contactType: "solution",
  },
  {
    id: "iot-automation",
    title: "IoT, automation and electronics solutions",
    summary: "Connected devices, automation and electronics for a defined purpose.",
    inquiryType: "hardware_software_solution",
    contactType: "solution",
  },
  {
    id: "pcb",
    title: "PCB design and prototyping",
    summary: "Circuit board design and working prototypes.",
    inquiryType: "hardware_software_solution",
    contactType: "solution",
  },
  {
    id: "research-prototypes",
    title: "Research and prototype development",
    summary: "Applied research and prototype development.",
    inquiryType: "project_development",
    contactType: "project",
  },
  {
    id: "consultation",
    title: "Technical consultation",
    summary: "Technical advice on a project, product or approach.",
    inquiryType: "hardware_software_solution",
    contactType: "solution",
  },
];

export const waysOfWorking = {
  title: "How we can work with you",
  lede: "These are different kinds of help. We will agree which one applies before work begins.",
  modes: [
    {
      title: "Mentoring",
      body: "You build it. We guide your thinking, review your approach and help you get unstuck.",
    },
    {
      title: "Collaboration",
      body: "You and Robokart build it together, with the work and credit shared as agreed.",
    },
    {
      title: "Prototyping",
      body: "Robokart builds an early working version to test an idea.",
    },
    {
      title: "Contracted development",
      body: "Robokart builds to a brief and scope agreed in writing.",
    },
  ],
  authorshipNote:
    "We don't promise academic results. For academic work, the student's work remains the student's own: our guidance supports your learning and is not a substitute for it.",
};

export const engineeringPage = {
  lede: "Robokart works on custom hardware and software, prototypes and applied research, alongside its teaching.",
  researchNote:
    "Research directions are research and development work. They are not finished products or deployed systems.",
};

export const researchDirections = [
  {
    title: "Disaster-response electric shallow-water airboat",
    kind: "Research and development",
  },
  { title: "Early-warning systems", kind: "Research and development" },
  { title: "UAV and VTOL development", kind: "Research and development" },
];

export const eventManagementPage = {
  lede: "Robokart organises its own events and can also plan and run technical events for other organisations.",
  examplesTitle: "Kinds of technical event",
  examples: [
    "Robotics competitions",
    "Hackathons",
    "Science fairs and exhibitions",
    "Workshops and bootcamps",
    "Drone, aviation and technical-sports events",
  ],
  examplesNote:
    "These are examples of the kinds of event Robokart works on. What we can deliver for a particular event depends on its requirements, venue and safety considerations.",
  labellingTitle: "Who is the organiser?",
  labelling:
    "On this website an event is always labelled by Robokart's role: organised by Robokart, managed for a partner, supported by Robokart, or participated in. When Robokart runs an event for another organisation, that organisation is shown as the organiser.",
};
