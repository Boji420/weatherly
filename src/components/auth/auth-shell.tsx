// The page around the login and signup cards (spec I1).
//
// From 640px: a block of our painted sky bleeds in from the top right
// (about 60% of the width, cut by the top and right edges, fading into
// the page on its left and bottom), and the card sits centred over it,
// 96px from the top. Dark mode paints the night sky and adds the landing's
// twinkling stars: they are plain CSS animations, no extra script loop.
// Below 640px: a 120px band of sky across the top instead, and the card
// full width under it, overlapping the band by 40px.
// The sky never moves on its own, so reduced motion changes nothing here
// (the stars stop twinkling, as on the landing).

import type { ReactNode } from "react"
import { PaintedSky } from "@/components/landing/painted-sky"
import { StarField } from "@/components/landing/star-field"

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
    <main className="relative isolate flex flex-1 flex-col overflow-hidden px-4 pb-16 sm:px-6">
      <div aria-hidden="true" className="auth-sky-band absolute inset-x-0 top-0 -z-10 h-[120px] overflow-hidden sm:hidden">
        <Sky />
      </div>
      <div aria-hidden="true" className="auth-sky-block absolute top-0 right-0 -z-10 hidden h-[min(640px,78vh)] w-[60vw] overflow-hidden sm:block">
        <Sky />
      </div>
      <div className="mx-auto mt-[80px] w-full max-w-[440px] sm:mt-24">{children}</div>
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
    <div className={`auth-card rounded-[12px] bg-surface px-6 pt-7 sm:px-8 ${footer ? "pb-1.5" : "pb-8"}`}>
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
