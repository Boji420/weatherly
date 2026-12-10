"use client"

// One card of the "Функции" bento grid (spec B5) that opens a detail
// panel (spec K, measured on Stripe).
//
// The card is a real <button> (aria-haspopup="dialog", aria-expanded),
// laid over the whole card; its name is the card's title. The preview is
// decoration: aria-hidden and inert, so nothing inside it can be clicked
// or reached with Tab. The light that follows the mouse is
// still the card's only JavaScript while closed: it writes the pointer's
// position into two CSS variables, and the CSS moves the light there.
//
// The panel is the browser's own modal <dialog> (showModal): it traps Tab
// inside, makes the page behind unreachable, and Escape asks it to close.
// We only add the motion and the bookkeeping:
// - open: the page stops scrolling (Lenis too), the backdrop fades in
//   (250ms), the panel rises 200px (800ms, panelIn curve), the card's sky
//   fades in inside it (800ms); keyboard focus goes to the panel heading;
// - close (×, Escape, or a click on the backdrop): backdrop fades out and
//   the panel drops 100px (300ms, overlayOut), THEN the dialog really
//   closes; focus goes back to the card without scrolling the page.
// Reduced motion: no movement, a 150ms fade only (CSS).
// The panel's contents are only mounted while it is open, so the live
// cards and the globe inside cost nothing until someone opens it.

import Link from "next/link"
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react"
import { lockPageScroll } from "@/lib/scroll-lock"
import { primaryButtonClass, secondaryButtonClass } from "@/components/button-styles"

export type BentoPanelContent = {
  heading: string
  text: string
  checklist: string[]
  // The visuals, already built by the section. Either two big tiles
  // (60/40) with real dashboard cards scaled to fill them (pictures:
  // hidden from screen readers, unreachable), or, for the map panel, one
  // full-width tile with the working illustration and a small caption
  // under it (review fix 14): REAL content, reachable by keyboard.
  visual: { tiles: [ReactNode, ReactNode] } | { map: ReactNode; caption: string }
}

type BentoCardProps = {
  title: string
  // A CSS gradient variable from globals.css, e.g. "var(--bento-dawn)".
  sky: string
  className?: string
  id?: string
  // The map fills the whole card; every other preview sits in the lower
  // two thirds, under the title.
  fullBleed?: boolean
  isLoggedIn: boolean
  panel: BentoPanelContent
  children: ReactNode
}

type Phase = "closed" | "open" | "closing"

export function BentoCard({ title, sky, className = "", id, fullBleed = false, isLoggedIn, panel, children }: BentoCardProps) {
  const [phase, setPhase] = useState<Phase>("closed")
  const cardRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const headingId = useId()

  function moveGlow(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return
    const card = event.currentTarget
    const box = card.getBoundingClientRect()
    card.style.setProperty("--glow-x", `${event.clientX - box.left}px`)
    card.style.setProperty("--glow-y", `${event.clientY - box.top}px`)
  }

  // Opening: show the dialog once its contents are on the page, lock the
  // page's scroll, move focus to the heading.
  useEffect(() => {
    if (phase !== "open") return
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    headingRef.current?.focus({ preventScroll: true })
    return lockPageScroll()
  }, [phase])

  // Safety net: if the closing animation never reports its end (e.g. the
  // tab was hidden mid-way), close anyway a little after it should have.
  useEffect(() => {
    if (phase !== "closing") return
    const timer = setTimeout(finishClosing, 450)
    return () => clearTimeout(timer)
  })

  function startClosing() {
    if (phase !== "open") return
    setPhase("closing")
  }

  // The closing animation has finished: really close. The dialog's
  // "close" event (below) then tidies up.
  function finishClosing() {
    dialogRef.current?.close()
  }

  // However the dialog closed (us, or the browser itself on a second
  // Escape): forget it and give focus back to the card, without scrolling.
  function onDialogClosed() {
    setPhase("closed")
    cardRef.current?.focus({ preventScroll: true })
  }

  return (
    <>
      {/* The card. The clickable part is a transparent <button> laid over
          the whole card (.bento-hit): the preview cannot sit INSIDE the
          button, because some previews contain buttons of their own and a
          button inside a button is broken HTML. */}
      <div id={id} onPointerMove={moveGlow} className={`bento group relative rounded-lg ${className}`}>
        <div className="bento-frame">
          <div className="bento-glow" />
        </div>
        <div className="bento-inner" style={{ backgroundImage: sky } as CSSProperties}>
          {/* Dark mode: the same sky, deeper, like the hero window. */}
          <div className="pointer-events-none absolute inset-0 dark:bg-background/25" />
          <div className="bento-glow" />

          <div
            aria-hidden="true"
            inert
            className={
              fullBleed
                ? "bento-preview absolute inset-0"
                : "bento-preview absolute inset-x-0 top-[26%] bottom-0 flex items-center justify-center px-5 pb-6 sm:px-8 sm:pb-8"
            }
          >
            {children}
          </div>

          <div aria-hidden="true" className="bento-title absolute top-6 left-6 sm:top-7 sm:left-7">
            <p className="type-h3 font-medium text-on-sky">{title}</p>
          </div>
          <EntryIcon />
        </div>
        <button
          ref={cardRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={phase !== "closed"}
          onClick={() => setPhase("open")}
          className="bento-hit absolute inset-0 z-10 rounded-lg"
        >
          <span className="sr-only">{title}</span>
        </button>
      </div>

      {phase !== "closed" && (
        <dialog
          ref={dialogRef}
          aria-labelledby={headingId}
          data-phase={phase}
          data-lenis-prevent
          className="bento-dialog"
          onCancel={(event) => {
            // Escape: animate out instead of vanishing.
            event.preventDefault()
            startClosing()
          }}
          onClose={onDialogClosed}
        >
          <div className="bento-dialog-backdrop" onClick={startClosing} />
          <div
            className="bento-panel"
            onAnimationEnd={(event) => {
              if (phase === "closing" && event.target === event.currentTarget) finishClosing()
            }}
          >
            <button type="button" onClick={startClosing} aria-label="Затвори" className="bento-panel-close">
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>

            <div className="grid gap-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-14">
              <div>
                <h2
                  ref={headingRef}
                  id={headingId}
                  tabIndex={-1}
                  className="text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-pretty outline-none sm:text-[32px]"
                >
                  {panel.heading}
                </h2>
                <p className="mt-4 text-[17px] leading-[1.55] text-muted">{panel.text}</p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  {isLoggedIn ? (
                    <Link href="/dashboard" className={`${primaryButtonClass} h-11 px-5 text-[16px]`}>
                      Към таблото
                    </Link>
                  ) : (
                    <>
                      <Link href="/signup" className={`${primaryButtonClass} h-11 px-5 text-[16px]`}>
                        Създайте акаунт
                      </Link>
                      <Link href="/login" className={`${secondaryButtonClass} h-11 px-5 text-[16px]`}>
                        Вход
                      </Link>
                    </>
                  )}
                </div>
              </div>
              <ul className="flex flex-col gap-4 self-center">
                {panel.checklist.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-[16px] leading-6">
                    <CheckIcon sky={sky} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {"map" in panel.visual ? (
              <figure className="mt-12 md:mt-16">
                <div className="relative h-[340px] overflow-hidden rounded-lg sm:h-[440px] md:h-[500px]">
                  <div className="bento-panel-sky absolute inset-0" style={{ backgroundImage: sky } as CSSProperties} />
                  <div className="absolute inset-0 dark:bg-background/25" />
                  {panel.visual.map}
                </div>
                <figcaption className="mt-3 text-[13px] leading-5 text-muted">{panel.visual.caption}</figcaption>
              </figure>
            ) : (
              <div className="mt-12 grid gap-4 md:mt-16 md:grid-cols-[3fr_2fr]">
                {panel.visual.tiles.map((tile, index) => (
                  <div
                    key={index}
                    // The real cards in the tiles are pictures: hidden from
                    // screen readers and unreachable (inert).
                    aria-hidden="true"
                    inert
                    className="relative h-[340px] overflow-hidden rounded-lg md:h-[440px]"
                  >
                    <div className="bento-panel-sky absolute inset-0" style={{ backgroundImage: sky } as CSSProperties} />
                    <div className="absolute inset-0 dark:bg-background/25" />
                    {/* The card is scaled up or down to fill the tile, less
                        its padding (review fix 15). */}
                    <div className="absolute inset-0 flex items-center justify-center p-5 sm:p-7">{tile}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </dialog>
      )}
    </>
  )
}

// The "+" in the top right (spec K1): a 38px faint glass circle, 16px in
// from the corner. On hover it turns 90° and grows 1.08 (entry token).
function EntryIcon() {
  return (
    <span aria-hidden="true" className="bento-entry absolute top-4 right-4 flex size-[38px] items-center justify-center rounded-pill bg-on-sky/15 text-on-sky backdrop-blur-sm">
      <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
        <path d="M10 4v12M4 10h12" />
      </svg>
    </span>
  )
}

// A small round check on the card's own sky.
function CheckIcon({ sky }: { sky: string }) {
  return (
    <span aria-hidden="true" className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-on-sky" style={{ backgroundImage: sky }}>
      <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m4 8.5 2.5 2.5L12 5.5" />
      </svg>
    </span>
  )
}
