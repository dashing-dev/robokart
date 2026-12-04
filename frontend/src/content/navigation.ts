export interface NavItem {
  label: string;
  href: string;
}

/** Primary navigation (brief §8). */
export const primaryNav: NavItem[] = [
  { label: "Academy", href: "/academy" },
  { label: "Shop", href: "/shop" },
  { label: "Engineering", href: "/engineering" },
  { label: "Events", href: "/community/events" },
  { label: "Community", href: "/community" },
  { label: "About", href: "/about" },
];

export const headerCta: NavItem = { label: "Explore Courses", href: "/academy/programs" };

export interface FooterGroup {
  heading: string;
  links: NavItem[];
}

export const footerGroups: FooterGroup[] = [
  {
    heading: "Academy",
    links: [
      { label: "Programs", href: "/academy/programs" },
      { label: "Institutional partnerships", href: "/academy/partnerships" },
      { label: "Exhibitions", href: "/academy/exhibitions" },
    ],
  },
  {
    heading: "Build with us",
    links: [
      { label: "Engineering and R&D", href: "/engineering" },
      { label: "Project services", href: "/engineering/services" },
      { label: "Software", href: "/software" },
      { label: "Event management", href: "/events/management" },
    ],
  },
  {
    heading: "Shop",
    links: [
      { label: "Components", href: "/shop" },
      { label: "Cart", href: "/cart" },
      { label: "Shipping and returns", href: "/shipping-returns" },
    ],
  },
  {
    heading: "Community",
    links: [
      { label: "Community hub", href: "/community" },
      { label: "Events", href: "/community/events" },
      { label: "Opportunities", href: "/community/opportunities" },
      { label: "News", href: "/community/articles" },
    ],
  },
  {
    heading: "Verify",
    links: [
      { label: "Certificate verification", href: "/verify/certificate" },
      { label: "Employee verification", href: "/verify/employee" },
    ],
  },
];

export const legalNav: NavItem[] = [
  { label: "Contact", href: "/contact" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];
