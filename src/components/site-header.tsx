// The one header for the whole site (build spec B1, Part C).
//
// Two versions of the same bar:
// - "landing": section links in the centre; on the right "Вход" +
//   "Създайте акаунт", or a single "Към таблото" if the visitor is
//   already logged in. On phones the links and buttons move into a
//   full-width menu behind a hamburger button.
// - "app" (dashboard): who is logged in + the logout button.
//
// A server component: it receives `isLoggedIn` / `email` from the page,
// which got them from supabase.auth.getUser() on the server. The header
// itself never decides who someone is.
//
// The look (measured on Vantage): sticky, 52px tall, page colour at 90%
// with an 8px blur behind it, so content scrolling underneath shows
// through softly, and a 1px line at the bottom.

import Link from "next/link"
import { primaryButtonClass } from "./button-styles"
import { SECTION_LINKS } from "./header-shared"
import { LogoutButton } from "./logout-button"
import { MobileMenu } from "./mobile-menu"
import { ThemeToggle } from "./theme-toggle"

type SiteHeaderProps =
  | { variant: "landing"; isLoggedIn: boolean }
  | { variant: "app"; email: string }

export function SiteHeader(props: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-50 h-[52px] border-b border-border bg-background/90 backdrop-blur-[8px] transition-colors motion-ui-slow">
      <div className="page-container grid h-full grid-cols-[1fr_auto] items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
        <Wordmark href={props.variant === "app" ? "/dashboard" : "/"} />
        {props.variant === "landing" ? (
          <LandingActions isLoggedIn={props.isLoggedIn} />
        ) : (
          <AppActions email={props.email} />
        )}
      </div>
    </header>
  )
}

function LandingActions({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    <>
      {/* Centre column: section links. Desktop and tablet only. */}
      {/* Gaps are tighter from 768 to 1023px so the whole row fits on a
          tablet, and back to full size from 1024px. */}
      <nav className="hidden items-center gap-5 md:flex lg:gap-7">
        {SECTION_LINKS.map((link) => (
          // A plain <a>, not <Link>: these jump within the same page.
          <a
            key={link.href}
            href={link.href}
            className="text-[15px] font-medium transition-colors motion-ui hover:text-muted"
          >
            {link.label}
          </a>
        ))}
      </nav>

      {/* Right column */}
      <div className="flex items-center justify-end gap-2 md:gap-3 lg:gap-4">
        <ThemeToggle />
        <div className="hidden items-center gap-3 md:flex lg:gap-4">
          {isLoggedIn ? (
            <Link href="/dashboard" className={`${primaryButtonClass} h-8 text-[13px]`}>
              Към таблото
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="whitespace-nowrap text-[15px] font-medium transition-colors motion-ui hover:text-muted"
              >
                Вход
              </Link>
              <Link href="/signup" className={`${primaryButtonClass} h-8 text-[13px]`}>
                Създайте акаунт
              </Link>
            </>
          )}
        </div>
        <MobileMenu isLoggedIn={isLoggedIn} />
      </div>
    </>
  )
}

function AppActions({ email }: { email: string }) {
  return (
    <div className="flex min-w-0 items-center justify-end gap-3 md:col-span-2">
      <p className="hidden truncate type-small text-muted sm:block">
        Влезли сте като {email}
      </p>
      <ThemeToggle />
      <LogoutButton />
    </div>
  )
}

// "Weatherly" in Inter 600 18px, with a small sun-behind-a-cloud mark.
export function Wordmark({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 justify-self-start text-[18px] font-semibold tracking-[-0.02em]"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
        {/* Sun, peeking out top right */}
        <circle cx="16" cy="7.5" r="4.5" className="fill-accent" />
        {/* Cloud in front: page colour inside, text colour outline */}
        <path
          d="M7 19h10a3 3 0 0 0 .4-5.97 4.5 4.5 0 0 0-8.7-.8A3 3 0 0 0 7 19Z"
          className="fill-background"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
      Weatherly
    </Link>
  )
}
