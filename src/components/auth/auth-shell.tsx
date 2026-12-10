// The page around the login and signup cards (spec I1, review fixes
// 11-13).
//
// From 640px: a block of our painted sky runs down the right of the page,
// the full height (about 60% of the width, fading into the page on its
// left), and the card sits over it, centred in the height. The Weatherly
// logo sits top left and links home. Dark mode paints the night sky, adds
// the landing's twinkling stars (plain CSS animations, no script loop) and
// uses the dashboard's navy colours (.auth-page in globals.css).
// Below 640px: a 120px band of sky across the top instead, the logo on it,
// and the card full width under the logo, overlapping the band.
// The sky never moves on its own, so reduced motion changes nothing here
// (the stars stop twinkling, as on the landing).

import type { ReactNode } from "react"
import { PaintedSky } from "@/components/landing/painted-sky"
import { StarField } from "@/components/landing/star-field"
import { Wordmark } from "@/components/site-header"

function Sky() {
  return (
    <>
      <PaintedSky paint="clear" />
      {/* isolate: the stars sit at -z-10 inside their own layer, so they
          stay above the painted sky rather than behind it. */}
      <div className="absolute inset-0 isolate hidden dark:block">
        <StarField />
      </div>
    </>
  )
}

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="auth-page relative isolate flex flex-1 flex-col overflow-hidden bg-background px-4 pb-16 text-foreground sm:px-6">
      <div aria-hidden="true" className="auth-sky-band absolute inset-x-0 top-0 -z-10 h-[120px] overflow-hidden sm:hidden">
        <Sky />
      </div>
      <div aria-hidden="true" className="auth-sky-block absolute inset-y-0 right-0 -z-10 hidden w-[60vw] overflow-hidden sm:block">
        <Sky />
      </div>
      {/* The logo, top left, back to the landing page (review fix 11). */}
      <div className="pt-5 sm:pt-6">
        <Wordmark href="/" />
      </div>
      {/* Phones: under the sky band. From 640px: centred in the height
          that is left (review fix 13), never closer than 48px to the top. */}
      <div className="mx-auto mt-6 w-full max-w-[440px] sm:my-auto sm:pt-12 sm:pb-6">{children}</div>
    </main>
  )
}

// The card itself (spec I2): heading, sub-line, the form, and the footer
// strip inset 6px from the card's sides and bottom. Sides are 32px from
// 640px; 24px on phones, so "Потвърдете паролата" and its show/hide
// button still fit on one row at 375px.
export function AuthCard({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string
  subtitle: ReactNode
  footer?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className={`auth-card rounded-[12px] px-6 pt-7 sm:px-8 ${footer ? "pb-1.5" : "pb-8"}`}>
      <h1 className="text-[22px] leading-[30px] font-medium tracking-[-0.2px]">{title}</h1>
      <div className="mt-1.5 text-[14px] leading-5 text-muted">{subtitle}</div>
      {children && <div className="mt-7">{children}</div>}
      {footer && (
        <div className="-mx-[18px] mt-6 sm:-mx-[26px] flex h-14 items-center justify-center rounded-[8px] border border-border bg-surface-strong/40 px-4 text-center text-[13px]">
          {footer}
        </div>
      )}
    </div>
  )
}
