"use client"

// The bar over the cards (spec J1, J4).
// - Desktop: the search pill on the left; the active city on the right.
// - Tablet and phone: the logo and the "Моите градове" button (opens the
//   sidebar as a drawer / sheet) on the first row; the search below it on
//   phones, next to it on tablets.

import type { ReactNode } from "react"
import { Wordmark } from "@/components/site-header"

type Props = {
  search: ReactNode
  place: ReactNode
  menuOpen: boolean
  onOpenMenu: () => void
}

export function TopBar({ search, place, menuOpen, onOpenMenu }: Props) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 lg:h-[72px] lg:flex-nowrap lg:py-0">
      <div className="flex w-full items-center justify-between gap-3 sm:w-auto lg:hidden">
        <Wordmark href="/dashboard" />
        <button
          type="button"
          onClick={onOpenMenu}
          aria-expanded={menuOpen}
          className="inline-flex h-9 items-center gap-2 rounded-pill border border-dash-line bg-dash-card px-3.5 text-[14px] font-medium transition-colors motion-ui hover:bg-dash-raised"
        >
          <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
            <path d="M10 2.5l2.3 4.7 5.2.8-3.8 3.6.9 5.1L10 14.3l-4.6 2.4.9-5.1-3.8-3.6 5.2-.8L10 2.5z" />
          </svg>
          Моите градове
        </button>
      </div>
      {/* z-30: the search's suggestions open over the cards below. */}
      <div className="relative z-30 w-full sm:min-w-0 sm:flex-1 lg:max-w-[440px]">{search}</div>
      <div className="hidden min-w-0 items-center gap-4 lg:ml-auto lg:flex">{place}</div>
    </header>
  )
}
