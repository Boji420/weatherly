// Pieces used by both the desktop header (site-header.tsx) and the phone
// menu (mobile-menu.tsx), kept in one place so the two never disagree.

// The landing page sections the header links scroll to.
export const SECTION_LINKS = [
  { href: "#features", label: "Функции" },
  { href: "#how-it-works", label: "Как работи" },
  { href: "#map", label: "Карта" },
] as const

// The primary button look.
// Light: filled sky blue, 8px corners (Vantage).
// Dark: cream pill with dark text (Cursor).
// Height and text size are added where it is used.
export const primaryButtonClass =
  "inline-flex items-center justify-center rounded-sm bg-accent px-4 font-semibold " +
  "text-background transition-colors motion-ui-slow hover:bg-accent/85 " +
  "dark:rounded-pill dark:bg-foreground dark:hover:bg-foreground/85"
