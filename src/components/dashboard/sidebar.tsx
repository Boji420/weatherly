"use client"

// The dashboard's sidebar (spec J2). ONE element that changes shape with
// the screen, so its contents (and the globe, J3) exist only once:
// - Desktop (1024px+): a fixed 240px column on the left, always open.
// - Tablet (640-1023px): a drawer that slides in from the left.
// - Phone (below 640px): a bottom sheet that slides up.
// On tablet and phone it opens from the "Моите градове" button in the top
// bar, and closes with its own close button, the Escape key or a tap on
// the dimmed page behind it. While closed there, it is `inert`: hidden
// from the keyboard and screen readers, not just moved off screen.
//
// Top to bottom: logo, "Моите градове", the globe (passed in as
// `globe`), theme toggle, who is logged in + logout.

import { useEffect, useId, useRef, type ReactNode } from "react"
import type { SavedFavorite } from "@/types/database"
import type { CitySearchResult } from "@/types/weather"
import type { FavoriteWeather } from "@/lib/use-favorite-weather"
import { useMediaQuery } from "@/lib/use-media-query"
import { degrees, countryName } from "@/lib/format"
import { GENERIC_ERROR_MESSAGE } from "@/lib/errors"
import { Wordmark } from "@/components/site-header"
import { ThemeToggle } from "@/components/theme-toggle"
import { LogoutButton } from "@/components/logout-button"
import { DashWeatherIcon } from "./dash-icons"

type Props = {
  open: boolean
  onClose: () => void
  favorites: SavedFavorite[] | null // null = the server could not read them
  weather: Record<string, FavoriteWeather>
  selected: CitySearchResult
  onSelect: (city: CitySearchResult) => void
  onRemove: (favorite: SavedFavorite) => void
  message: string | null
  onRetryList: () => void
  email: string
  globe?: ReactNode
}

export function Sidebar(props: Props) {
  const { open, onClose } = props
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  const closeRef = useRef<HTMLButtonElement>(null)
  const drawer = !isDesktop

  // Opened: move the keyboard focus into it, close on Escape, and stop
  // the page behind from scrolling. Closed again: focus goes back to
  // whatever opened it (the "Моите градове" button), not to the page top.
  useEffect(() => {
    if (!open || !drawer) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    document.addEventListener("keydown", onKey)
    const root = document.documentElement
    const before = root.style.overflow
    root.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      root.style.overflow = before
      opener?.focus()
    }
  }, [open, drawer, onClose])

  return (
    <>
      {/* The dimmed page behind the open drawer/sheet; a tap closes it.
          aria-hidden: the close button is the accessible way out. */}
      <div
        aria-hidden="true"
        onClick={onClose}
        data-open={open || undefined}
        className="pointer-events-none fixed inset-0 z-40 bg-black/45 opacity-0 transition-opacity motion-ui-slow data-open:pointer-events-auto data-open:opacity-100 lg:hidden"
      />

      <aside
        aria-label="Моите градове"
        data-open={open || undefined}
        inert={drawer && !open}
        className={[
          "z-50 flex flex-col bg-dash-panel transition-transform motion-ui-slow motion-reduce:transition-none",
          // Phone: bottom sheet.
          "fixed inset-x-0 bottom-0 max-h-[88dvh] translate-y-full overflow-y-auto rounded-t-2xl border-t border-dash-line data-open:translate-y-0",
          // Tablet: left drawer.
          "sm:inset-x-auto sm:inset-y-0 sm:left-0 sm:max-h-none sm:w-[300px] sm:-translate-x-full sm:translate-y-0 sm:rounded-none sm:border-t-0 sm:border-r sm:data-open:translate-x-0",
          // Desktop: a column in the page, always shown.
          "lg:sticky lg:top-0 lg:bottom-auto lg:z-auto lg:h-dvh lg:w-[240px] lg:translate-x-0",
        ].join(" ")}
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4 lg:pt-6">
          <Wordmark href="/dashboard" />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Затвори"
            className="inline-flex size-9 items-center justify-center rounded-full text-muted transition-colors motion-ui hover:bg-dash-raised hover:text-foreground lg:hidden"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>

        <MyCities {...props} />

        {props.globe && <div className="mt-2 px-5">{props.globe}</div>}

        <div className="mt-auto flex flex-col gap-4 border-t border-dash-line px-5 pt-4 pb-5">
          <ThemeToggle />
          <div className="flex min-w-0 items-center justify-between gap-3">
            <p className="min-w-0 truncate text-[13px] text-muted" title={props.email}>
              {props.email}
            </p>
            <LogoutButton />
          </div>
        </div>
      </aside>
    </>
  )
}

// Exported for the landing's "Любими" panel (spec K), which shows the
// same list with example cities.
export type MyCitiesProps = Pick<Props, "favorites" | "weather" | "selected" | "onSelect" | "onRemove" | "message" | "onRetryList" | "onClose">

export function MyCities({ favorites, weather, selected, onSelect, onRemove, message, onRetryList, onClose }: MyCitiesProps) {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="px-3">
      <h2 id={headingId} className="px-2 pb-2 text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">
        Моите градове
      </h2>

      {favorites === null ? (
        <div className="px-2 text-[13px]">
          <p>{GENERIC_ERROR_MESSAGE}</p>
          <button type="button" onClick={onRetryList} className="mt-1 underline underline-offset-4">
            Опитайте отново
          </button>
        </div>
      ) : favorites.length === 0 ? (
        <p className="px-2 text-[13px] leading-5 text-muted">
          Все още нямате запазени градове. Натиснете звездичката, за да запазите град.
        </p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {favorites.map((favorite) => {
            const country = favorite.country ?? ""
            const isActive = favorite.city_name === selected.name && country === selected.country
            const state = weather[favorite.id] ?? { status: "loading" }
            return (
              <li key={favorite.id} className="group relative flex items-center rounded-md transition-colors motion-ui hover:bg-dash-raised data-active:bg-dash-raised" data-active={isActive || undefined}>
                {/* The accent bar on the active city. */}
                {isActive && <span aria-hidden="true" className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-accent" />}
                <button
                  type="button"
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => {
                    onSelect({ name: favorite.city_name, country, lat: favorite.lat, lon: favorite.lon })
                    onClose()
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2.5 py-2 pr-1 pl-3 text-left"
                >
                  {state.status === "loaded" ? (
                    <DashWeatherIcon icon={state.data.icon} label="" size="sm" />
                  ) : (
                    <span className="size-8 shrink-0" />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[14px] leading-5 font-medium">{favorite.city_name}</span>
                    <span className="truncate text-[12px] leading-4 text-muted">{countryName(country)}</span>
                  </span>
                  <span className="shrink-0 text-[14px] tabular-nums">
                    {state.status === "loaded" && degrees(state.data.tempC)}
                    {state.status === "loading" && (
                      <>
                        <span className="sr-only">Зареждане…</span>
                        <span aria-hidden="true" className="block h-4 w-8 rounded bg-dash-raised motion-safe:animate-pulse" />
                      </>
                    )}
                  </span>
                </button>
                {/* Remove: shown on hover or keyboard focus; always on
                    touch screens, which have no hover. */}
                <button
                  type="button"
                  onClick={() => onRemove(favorite)}
                  aria-label={`Премахни ${favorite.city_name} от любими`}
                  className="mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted opacity-0 transition-opacity motion-ui group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 pointer-coarse:opacity-100"
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {message && (
        <p role="status" className="mt-2 px-2 text-[13px]">
          {message}
        </p>
      )}
    </section>
  )
}
