// "Един дизайн. Всяко небе." (build spec G2, from Webflow's slanted
// wall of screenshots). Replaces the three city cards (B8): the same idea,
// many cities each under its own sky, done as one gallery.
//
// The 12 cards are the 12 marquee cities, with data the page has already
// fetched on the server (current weather + forecast): no extra requests.
// Each card is a small dashboard on that city's real sky: city, local
// time, big temperature, condition, today's high and low.
//
// This part runs on the server and only prepares plain data. The moving
// parts (sliding with the scroll, the hover lift) are in SkyWallStrip.

import type { CityWeather } from "@/lib/landing-data"
import { todayRange } from "@/lib/landing-data"
import type { ForecastResponse } from "@/types/weather"
import { Reveal } from "@/components/reveal"
import { SkyWallStrip, type SkyWallCard } from "./sky-wall-strip"

type SkyWallProps = {
  cities: CityWeather[]
  forecasts: Record<string, ForecastResponse>
  isLoggedIn: boolean
}

export function SkyWall({ cities, forecasts, isLoggedIn }: SkyWallProps) {
  if (cities.length === 0) return null

  const cards: SkyWallCard[] = cities.map(({ name, weather }) => ({
    name,
    tempC: weather.tempC,
    description: weather.description,
    icon: weather.icon,
    timezoneOffset: weather.timezoneOffset,
    range: todayRange(weather, forecasts[name]),
  }))

  return (
    <section className="relative isolate overflow-x-clip bg-night text-on-sky dark:bg-background sm:flex sm:h-svh sm:max-h-[900px] sm:min-h-[760px] sm:flex-col sm:justify-center">
      <div className="page-container pt-20 text-center sm:pt-0">
        <Reveal>
          <h2 className="type-display font-medium! text-balance">Един дизайн. Всяко небе.</h2>
          <p className="mt-4 type-small text-on-sky/60">Всяка карта е живо време в този момент.</p>
        </Reveal>
      </div>
      <SkyWallStrip cards={cards} href={isLoggedIn ? "/dashboard" : "/signup"} />
    </section>
  )
}
