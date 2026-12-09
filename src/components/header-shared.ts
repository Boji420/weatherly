// The section links, used by both the desktop header (site-header.tsx)
// and the phone menu (mobile-menu.tsx), so the two never disagree.
// Button styles live in button-styles.ts.

// The landing page sections the header links scroll to.
export const SECTION_LINKS = [
  { href: "#features", label: "Функции" },
  { href: "#how-it-works", label: "Как работи" },
  { href: "#map", label: "Карта" },
] as const
