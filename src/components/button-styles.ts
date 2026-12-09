// The two button looks, as Tailwind class lists, shared by the header,
// the phone menu and the hero. Height and text size are added where each
// one is used (32px in the header, 44px in the hero and menu).
// whitespace-nowrap: a button label never breaks onto two lines.

// Primary. Light: filled sky blue, 8px corners (Vantage).
//          Dark: cream pill with dark text (Cursor).
export const primaryButtonClass =
  "inline-flex items-center justify-center whitespace-nowrap rounded-sm bg-accent px-4 font-semibold " +
  "text-background transition-colors motion-ui-slow hover:bg-accent/85 " +
  "dark:rounded-pill dark:bg-foreground dark:hover:bg-foreground/85"

// Secondary. Light: outlined, 8px corners (Vantage).
//            Dark: dark pill with a faint cream edge (Cursor).
export const secondaryButtonClass =
  "inline-flex items-center justify-center whitespace-nowrap rounded-sm border border-border-strong bg-background px-4 " +
  "font-semibold transition-colors motion-ui-slow hover:bg-surface " +
  "dark:rounded-pill dark:border-border dark:bg-surface-strong dark:hover:bg-surface"
