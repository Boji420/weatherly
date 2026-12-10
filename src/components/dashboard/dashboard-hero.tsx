// The top of the dashboard, iOS Weather style: no card, straight on the
// sky (spec DESIGN DIRECTION, dashboard item 2). City name, a huge thin
// temperature, the condition, and today's high and low.
//
// Three states, all visible: loading (pale blocks where the text will
// be), error (the message + "Опитайте отново"), loaded.
//
// The rolling number: when you switch city, the temperature element is
// NOT removed while the new reading loads. It is only made invisible, and
// still holds the old city's number. When the new reading arrives it
// becomes visible again with the new number, so its digits roll from the
// old value to the new one (NumberFlow). The old number is never visible
// next to the new city's name.

import type { ReactNode } from "react"
import type { CitySearchResult, CurrentWeather } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { degrees } from "@/lib/format"
import { SectionError } from "@/components/section-error"
import { RollingTemperature } from "@/components/weather-ios/rolling-temperature"

type DashboardHeroProps = {
  city: CitySearchResult
  state: ApiState<CurrentWeather>
  // The temperature to hold in the rolling number: the new city's when
  // loaded, the previous city's (invisible) while loading. null = none yet.
  heldTempC: number | null
  // Today's high and low. null until the forecast has loaded too.
  range: { highC: number; lowC: number } | null
  onRetry: () => void
  action: ReactNode // the save button
  className?: string
}

// Pale rounded blocks on the sky. motion-safe: no pulsing under reduced motion.
const skeleton = "rounded-md bg-on-sky/20 motion-safe:animate-pulse"

export function DashboardHero({ city, state, heldTempC, range, onRetry, action, className = "" }: DashboardHeroProps) {
  const loaded = state.status === "loaded"
  return (
    <section
      aria-busy={state.status === "loading"}
      className={`flex flex-col items-center pt-4 pb-2 text-center text-on-sky sm:pt-8 ${className}`}
    >
      <h1 className="text-[30px] leading-tight font-medium tracking-[-0.02em] sm:text-[36px]">{city.name}</h1>

      {state.status === "error" ? (
        // The message sits in a glass pill so it is readable on any sky.
        <div className="glass mt-4 rounded-lg px-4 py-3 text-foreground">
          <SectionError message={state.message} onRetry={onRetry} />
        </div>
      ) : (
        <>
          {/* Fixed height = the numeral's line, so nothing below jumps
              when the number appears. */}
          <div className="relative flex h-[88px] items-center justify-center sm:h-[112px]">
            {heldTempC !== null && (
              <RollingTemperature
                valueC={heldTempC}
                // Inter 200, 112px (88 on phones): the `temp-hero` token.
                // The small left padding balances the "°" on the right, so
                // the digits themselves look centred.
                className={`type-temp-hero block pl-[0.12em] transition-opacity motion-ui-slow ${loaded ? "" : "opacity-0"}`}
              />
            )}
            {!loaded && (
              <>
                <span className="sr-only">Зареждане…</span>
                {heldTempC === null && <span aria-hidden="true" className={`h-[70%] w-36 sm:w-44 ${skeleton}`} />}
              </>
            )}
          </div>

          {loaded ? (
            <>
              {/* OpenWeatherMap writes "предимно облачно"; first-letter
                  capitalises it for display without changing the data. */}
              <p className="text-[20px] leading-snug font-medium first-letter:uppercase">{state.data.description}</p>
              <p className="mt-0.5 flex h-6 gap-3 text-[17px] font-medium">
                {range && (
                  <>
                    <span>Макс. {degrees(range.highC)}</span>
                    <span>Мин. {degrees(range.lowC)}</span>
                  </>
                )}
              </p>
            </>
          ) : (
            <div aria-hidden="true" className="flex flex-col items-center gap-2 pt-1">
              <span className={`h-5 w-32 ${skeleton}`} />
              <span className={`h-4 w-28 ${skeleton}`} />
            </div>
          )}
        </>
      )}

      <div className="mt-4">{action}</div>
    </section>
  )
}
