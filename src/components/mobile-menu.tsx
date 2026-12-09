"use client"

// The phone menu (build spec B1, "Mobile"): a hamburger button that opens
// a full-width sheet under the header with the section links and the
// account buttons. Hidden from 768px up, where the header has room to
// show everything in one row.
//
// It is a client component because it remembers whether it is open and
// reacts to taps and keys.
//
// Behaviour:
// - The two lines of the icon turn into an X (transform only).
// - The sheet fades in and slides down 8px (opacity + transform, ui-slow).
// - While open, the page behind it can't scroll.
// - Closes on: the button again, tapping a link, Escape (focus goes back
//   to the button), or the window growing to tablet width.
// - While closed it is `inert`: invisible AND unreachable by keyboard and
//   screen readers, so nobody can tab into a menu they can't see.

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { primaryButtonClass, SECTION_LINKS } from "./header-shared"

// Same breakpoint as Tailwind's `md:` used in site-header.tsx.
const DESKTOP_QUERY = "(min-width: 768px)"

export function MobileMenu({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    // Stop the page behind the sheet from scrolling.
    const root = document.documentElement
    root.style.overflow = "hidden"

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }

    // Rotating a tablet, or widening the window, past 768px: the desktop
    // header takes over, so the sheet must not stay open behind it.
    const desktop = window.matchMedia(DESKTOP_QUERY)
    function onBreakpoint(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false)
    }

    document.addEventListener("keydown", onKeyDown)
    desktop.addEventListener("change", onBreakpoint)
    return () => {
      root.style.overflow = ""
      document.removeEventListener("keydown", onKeyDown)
      desktop.removeEventListener("change", onBreakpoint)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        // Names the action: "Меню" opens it, "Затвори менюто" closes it.
        aria-label={open ? "Затвори менюто" : "Меню"}
        className="flex size-11 items-center justify-center rounded-sm"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          {/* Two lines 6px apart. Open: each moves to the centre and turns
              45°, making an X. transform-box makes them turn around their
              own middle. */}
          <path
            d="M5 9h14"
            className={`transition-transform motion-ui-slow [transform-box:fill-box] [transform-origin:center] ${open ? "translate-y-[3px] rotate-45" : ""}`}
          />
          <path
            d="M5 15h14"
            className={`transition-transform motion-ui-slow [transform-box:fill-box] [transform-origin:center] ${open ? "-translate-y-[3px] -rotate-45" : ""}`}
          />
        </svg>
      </button>

      <div
        id="mobile-menu"
        inert={!open}
        className={`absolute inset-x-0 top-full h-[calc(100dvh-52px)] overflow-y-auto bg-background transition-[opacity,transform] motion-ui-slow ${
          open ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0"
        }`}
      >
        <nav className="page-container flex flex-col pt-2">
          {SECTION_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={close}
              className="flex h-14 items-center border-b border-border type-h3"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="page-container flex flex-col gap-3 pt-8 pb-8">
          {isLoggedIn ? (
            <Link href="/dashboard" onClick={close} className={`${primaryButtonClass} h-11 text-[15px]`}>
              Към таблото
            </Link>
          ) : (
            <>
              <Link href="/signup" onClick={close} className={`${primaryButtonClass} h-11 text-[15px]`}>
                Създайте акаунт
              </Link>
              <Link
                href="/login"
                onClick={close}
                className="inline-flex h-11 items-center justify-center rounded-sm border border-border-strong text-[15px] font-semibold dark:rounded-pill dark:border-border dark:bg-surface-strong"
              >
                Вход
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
