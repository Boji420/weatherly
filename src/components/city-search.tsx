"use client"

// City search with a dropdown of matches.
//
// Typing waits 350 ms after the last keystroke before asking the server
// (debouncing), so "Пловдив" costs one request, not seven. Each new search
// cancels the previous one, so a slow old answer can never overwrite a
// newer one.
//
// Keyboard: ArrowDown/ArrowUp move, Enter picks, Escape closes. The ARIA
// roles (combobox, listbox, option) let screen readers announce the list
// and the highlighted city.

import { useEffect, useId, useState, type KeyboardEvent } from "react"
import type { CitySearchResult } from "@/types/weather"
import { errorMessageFor, GENERIC_ERROR_MESSAGE } from "@/lib/errors"
import { countryName } from "@/lib/format"

const DEBOUNCE_MS = 350

// The answer we got for one specific query. Remembering WHICH query it
// belongs to lets us tell "still searching" apart from "done" without
// extra flags: if the answer is for an older query, we are still searching.
type SearchResult =
  | { query: string; status: "loaded"; cities: CitySearchResult[] }
  | { query: string; status: "error"; message: string }

// What the dropdown shows. Exactly one at a time.
type View =
  | { status: "idle" }
  | { status: "too-short" }
  | { status: "searching" }
  | { status: "no-results" }
  | { status: "error"; message: string }
  | { status: "results"; cities: CitySearchResult[] }

// "Пловдив, Пловдив, България": the country in Bulgarian (Intl), the
// region only when it is written in Cyrillic. Open-Meteo has no Bulgarian
// name for many foreign regions ("Masovian Voivodeship"), and a Latin
// region in a Bulgarian line reads as a mistake (live review fix 4).
const CYRILLIC = /[\u0400-\u04FF]/
export function formatCity(city: CitySearchResult): string {
  const region = city.state && CYRILLIC.test(city.state) ? city.state : undefined
  return [city.name, region, countryName(city.country)].filter(Boolean).join(", ")
}

type Props = { onSelect: (city: CitySearchResult) => void }

const MIN_LETTERS = 3

export function CitySearch({ onSelect }: Props) {
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<SearchResult | null>(null)
  const [attempt, setAttempt] = useState(0) // bumped by "Опитайте отново"
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1) // -1 = nothing highlighted

  const listId = useId()
  const optionId = (i: number) => `${listId}-option-${i}`
  const trimmed = query.trim()
  // Open-Meteo finds nothing for one or two letters, so below three we do
  // not ask it at all and show a hint instead of "no results" (review
  // fix 9). Counted as characters, so Cyrillic counts right.
  const tooShort = trimmed !== "" && [...trimmed].length < MIN_LETTERS

  // --- Fetching, debounced ---------------------------------------------------
  useEffect(() => {
    if (trimmed === "" || [...trimmed].length < MIN_LETTERS) return

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: trimmed })
        const response = await fetch(`/api/geocode?${params}`, {
          signal: controller.signal,
        })
        const body: unknown = await response.json()
        if (!response.ok) {
          setResult({ query: trimmed, status: "error", message: errorMessageFor(body) })
          return
        }
        // Our own route guarantees this shape (it validates upstream data).
        setResult({ query: trimmed, status: "loaded", cities: body as CitySearchResult[] })
      } catch {
        // Aborted on purpose because a newer search started: not an error.
        if (controller.signal.aborted) return
        // Wifi off, server down: a readable message instead of a blank box.
        setResult({ query: trimmed, status: "error", message: GENERIC_ERROR_MESSAGE })
      }
    }, DEBOUNCE_MS)

    // Runs when the query changes again before the timer fires, or when
    // the component disappears: forget the pending search.
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [trimmed, attempt])

  // --- Work out what to show --------------------------------------------------
  let view: View
  if (trimmed === "") view = { status: "idle" }
  else if (tooShort) view = { status: "too-short" }
  else if (result === null || result.query !== trimmed) view = { status: "searching" }
  else if (result.status === "error") view = { status: "error", message: result.message }
  else if (result.cities.length === 0) view = { status: "no-results" }
  else view = { status: "results", cities: result.cities }

  const cities = view.status === "results" ? view.cities : []
  const showDropdown = open && view.status !== "idle"

  // --- Actions ---------------------------------------------------------------
  function choose(city: CitySearchResult) {
    onSelect(city)
    setQuery("")
    setResult(null)
    setOpen(false)
    setActiveIndex(-1)
  }

  function retry() {
    setResult(null) // back to "searching" straight away
    setAttempt((n) => n + 1) // re-runs the effect above
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false)
      setActiveIndex(-1)
      return
    }
    if (cities.length === 0) return

    if (event.key === "ArrowDown") {
      event.preventDefault() // stop the cursor jumping to the end of the text
      setOpen(true)
      setActiveIndex((i) => (i + 1) % cities.length) // wraps to the top
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((i) => (i <= 0 ? cities.length - 1 : i - 1)) // wraps to the bottom
    } else if (event.key === "Enter" && showDropdown) {
      event.preventDefault()
      // Nothing highlighted yet? Enter takes the best match.
      choose(cities[activeIndex >= 0 ? activeIndex : 0])
    }
  }

  // --- Render ----------------------------------------------------------------
  return (
    <div className="relative w-full">
      {/* The top bar's search pill (dashboard v2, spec J4): wide, rounded,
          magnifier on the left. The label is kept for screen readers;
          sighted visitors read the placeholder next to the magnifier. */}
      <label htmlFor={`${listId}-input`} className="sr-only">
        Търсене на градове
      </label>
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        <circle cx="7" cy="7" r="4.75" />
        <path d="m10.5 10.5 3.25 3.25" />
      </svg>
      <input
        id={`${listId}-input`}
        type="text"
        role="combobox"
        autoComplete="off"
        spellCheck={false}
        aria-expanded={showDropdown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          showDropdown && activeIndex >= 0 ? optionId(activeIndex) : undefined
        }
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
          setActiveIndex(-1)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        placeholder="Търсете град…"
        className="h-11 w-full rounded-pill border border-dash-line bg-dash-card pr-4 pl-11 text-base text-foreground shadow-dash placeholder:text-muted focus:border-accent"
      />

      {showDropdown && (
        <div
          // Clicking inside the dropdown would normally take focus away from
          // the input and close it before the click lands. This prevents that.
          onMouseDown={(e) => e.preventDefault()}
          // input-border: in dark mode a shadow is invisible, so the edge
          // is what separates the dropdown from the card underneath. Same
          // visible edge as the search input it belongs to.
          // Solid, not glass: a list of place names must be easy to read
          // whatever sky or card is behind it. It floats, so it gets the
          // floating shadow (spec A4).
          className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-input-border bg-background text-foreground shadow-float"
        >
          {view.status === "results" ? (
            <ul id={listId} role="listbox" aria-label="Търсене на градове">
              {view.cities.map((city, i) => (
                <li
                  key={`${city.lat},${city.lon}`}
                  id={optionId(i)}
                  role="option"
                  aria-selected={i === activeIndex}
                  onClick={() => choose(city)}
                  className={`cursor-pointer px-4 py-3 text-sm hover:bg-surface ${
                    i === activeIndex ? "bg-surface-strong" : ""
                  }`}
                >
                  {formatCity(city)}
                </li>
              ))}
            </ul>
          ) : (
            // Searching, no results and errors are each their own visible
            // message, announced to screen readers as it changes.
            <div id={listId} role="status" className="px-4 py-3 text-sm">
              {view.status === "searching" && (
                <span className="text-muted">Зареждане…</span>
              )}
              {view.status === "too-short" && <span className="text-muted">Въведете поне 3 букви</span>}
              {view.status === "no-results" && <span>Няма намерени резултати</span>}
              {view.status === "error" && (
                <div className="flex items-center justify-between gap-3">
                  <span>{view.message}</span>
                  <button
                    type="button"
                    onClick={retry}
                    className="shrink-0 font-medium underline underline-offset-4"
                  >
                    Опитайте отново
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
