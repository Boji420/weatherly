// "Времето за цялата Земя." (build spec H1, from Cloudflare's "Region:
// Earth"). Replaces the night stats (B7): the same night sky and
// twinkling stars, now with a dotted globe in it.
//
// - The globe (GlobeCanvas) carries the 12 marquee cities as markers,
//   peach for 15° and warmer, blue for colder, with data the page has
//   already fetched (no extra requests). Three cities get an HTML label
//   (icon + "София 2°") pinned to their dot.
// - Two callouts in Cloudflare's frame (dashed line, solid corner
//   brackets). Left: what the city search can find. The spec's "200 000
//   places" line is NOT used: Open-Meteo's geocoding docs give no count
//   (checked 10 Dec 2026), so the fallback line is shown. Right: the
//   freshness guard, which is true and a good thing to explain.
// - Only the top ~65% of the globe shows; the feature grid below cuts it
//   off, as on Cloudflare.
//
// This part runs on the server; only GlobeCanvas runs in the browser.

import type { ReactNode } from "react"
import type { CityWeather } from "@/lib/landing-data"
import { degrees } from "@/lib/format"
import { Reveal } from "@/components/reveal"
import { revealStaggerMs } from "@/lib/motion"
import { StarField } from "./star-field"
import { GlobeCanvas, type GlobeLabel, type GlobeMarker } from "./globe-canvas"
import { GlobeOverlay } from "./globe-overlay"

// The three cities that get a label (spec H1): Sofia plus two others on
// the side facing you. ASCII ids: they become CSS anchor names. The globe
// only sways 60° each way around Sofia, so Sofia's label is always shown.
// On phones only the first (Sofia) is labelled.
const LABELLED: Record<string, string> = {
  София: "sofia",
  Лондон: "london",
  Дубай: "dubai",
}

const FEATURES = [
  {
    title: "Всеки град по света",
    text: "Търсете на български или латиница — намираме и малките населени места.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
      </>
    ),
  },
  {
    title: "Винаги актуално",
    text: "Данните се обновяват на всеки 10 минути, а остарели измервания никога не се показват.",
    icon: (
      <>
        <path d="M20 12a8 8 0 1 1-2.34-5.66" />
        <path d="M20 4v4.5h-4.5" />
        <path d="M12 8v4l2.5 2" />
      </>
    ),
  },
  {
    title: "Безплатно",
    text: "Без банкова карта, без скрити такси. Създайте акаунт за секунди.",
    icon: (
      <>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <path d="M3 10h18M4 4l16 16" />
      </>
    ),
  },
]

// Where the 6px squares sit: both ends of each vertical line, top and
// bottom of the grid.
const GRID_CORNERS = ["left-0", "left-1/3", "left-2/3", "left-full"].flatMap((x) => [
  `${x} -top-[3.5px] -translate-x-1/2`,
  `${x} -bottom-[3.5px] -translate-x-1/2`,
])

// The globe and its labels and callouts, once the cities' weather is here
// (streamed in, landing-streams.tsx). Until then the globe window is
// already there, empty, at its full height.
export function GlobeFromData({ cities }: { cities: CityWeather[] }) {
  const markers: GlobeMarker[] = cities.map(({ name, weather }) => ({
    name,
    lat: weather.lat,
    lon: weather.lon,
    tempC: weather.tempC,
  }))
  const labels: GlobeLabel[] = Object.entries(LABELLED).flatMap(([name, id]) => {
    const weather = cities.find((city) => city.name === name)?.weather
    return weather
      ? [{ id, name, lat: weather.lat, lon: weather.lon, tempLabel: degrees(weather.tempC), icon: weather.icon }]
      : []
  })
  return (
    <>
      <GlobeCanvas markers={markers} labels={labels} />
      <GlobeOverlay />
    </>
  )
}

export function GlobeSection({ globe }: { globe: ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-night text-on-sky dark:bg-surface">
      <StarField />
      {/* Dark mode: no top padding, this band continues the "Как работи"
          band above (same colour). Light mode: the only navy band on the
          page, so it gets its full top padding. */}
      <div className="page-container section-y pb-0! dark:pt-0!">
        <Reveal className="text-center">
          <h2 className="type-h2 font-medium! tracking-[-0.025em] text-balance">Времето за цялата Земя.</h2>
          <p className="mt-4 type-lead text-on-sky/70">Търсете всеки град — от София до Сидни.</p>
        </Reveal>

        {/* The globe window: the canvas is taller than this box, so only
            its top part shows (Cloudflare's crop). */}
        <div className="relative mt-10 h-[300px] overflow-hidden sm:mt-14 sm:h-[715px]">
          {globe}
        </div>

        <ul className="relative z-10 grid border-y border-on-sky/12.5 md:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <li
              key={feature.title}
              className="relative border-on-sky/12.5 px-1 py-8 max-md:not-first:border-t md:px-8 md:py-10 md:not-first:border-l"
            >
              <Reveal delayMs={index * revealStaggerMs}>
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-6 text-on-sky"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {feature.icon}
                </svg>
                <h3 className="mt-5 text-[18px] leading-[1.2] font-semibold">{feature.title}</h3>
                <p className="mt-2 text-[16px] leading-6 text-on-sky/70">{feature.text}</p>
              </Reveal>
            </li>
          ))}
          {/* Small 6px squares where the grid lines meet (Cloudflare). */}
          {GRID_CORNERS.map((corner) => (
            <span key={corner} aria-hidden="true" className={`absolute size-1.5 bg-on-sky/40 max-md:hidden ${corner}`} />
          ))}
        </ul>
        <div aria-hidden="true" className="h-16 sm:h-24" />
      </div>
    </section>
  )
}
