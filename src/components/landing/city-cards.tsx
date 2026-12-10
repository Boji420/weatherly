// "Където и да сте." (build spec B8): three cities, live. Vantage uses
// this layout for testimonials; we have no customers to quote, so each
// card shows a real city's weather right now instead.
//
// Each card's sky is picked from that city's actual condition and
// whether it is day or night there (the same mapping the dashboard
// uses), so the three cards usually look different from each other.
// Content sits at the bottom: big thin temperature (rolls up from 0),
// city, condition, and the local time there.

import Link from "next/link"
import type { CityWeather } from "@/lib/landing-data"
import { revealStaggerMs } from "@/lib/motion"
import { skyFor, skyGradient } from "@/lib/sky"
import { Reveal } from "@/components/reveal"
import { RollingTemperature } from "@/components/weather-ios/rolling-temperature"
import { WeatherIcon } from "@/components/weather-ios/weather-icon"
import { CityClock } from "./city-clock"

export function CityCards({ cities }: { cities: CityWeather[] }) {
  if (cities.length === 0) return null

  return (
    <section className="page-container section-y">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Reveal>
          <h2 className="type-h2 text-foreground">Където и да сте.</h2>
        </Reveal>
        <Link
          href="/dashboard"
          className="type-body-lg text-accent underline-offset-4 transition-colors motion-ui hover:underline"
        >
          Отворете таблото →
        </Link>
      </div>

      <ul className="mt-10 grid grid-cols-1 gap-4 sm:mt-14 md:grid-cols-3 md:gap-6">
        {cities.map(({ name, weather }, index) => (
          <li key={name}>
            <Reveal delayMs={index * revealStaggerMs}>
              <article
                className="lift relative isolate flex h-[380px] flex-col justify-between rounded-lg p-6 text-on-sky md:h-[480px]"
                style={{ backgroundImage: skyGradient(skyFor(weather.icon)) }}
              >
                {/* Dark mode: the same sky, deeper. */}
                <div className="pointer-events-none absolute inset-0 -z-[1] rounded-lg dark:bg-background/25" />
                {/* A soft night shade under the text: a pale daytime sky
                    (cloudy Tokyo, ~2:1) would leave white text unreadable.
                    With it, the lightest sky still gives ~4.8:1. */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-[1] h-2/3 rounded-b-lg bg-linear-to-t from-night/40 to-transparent" />
                <WeatherIcon icon={weather.icon} label="" className="size-16" animated />
                <div>
                  <RollingTemperature
                    valueC={weather.tempC}
                    countUpOnView
                    className="block text-[64px] leading-none font-extralight tracking-[-0.04em]"
                  />
                  <h3 className="mt-3 type-h3">{name}</h3>
                  <p className="mt-1 type-body font-medium first-letter:uppercase">{weather.description}</p>
                  <p className="mt-3 font-mono text-[14px] text-on-sky-muted">
                    <CityClock timezoneOffset={weather.timezoneOffset} />
                  </p>
                </div>
              </article>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  )
}
