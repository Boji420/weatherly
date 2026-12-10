// "Weatherly знае какво прави времето." (build spec G1, from Notion's
// orbiting app icons). A calm, readable card in the middle, the motion all
// around it: 12 weather icons circling slowly, and every 8 seconds the
// card switches city (София · Лондон · Токио · Дубай).
//
// Everything in the card is real, from data the page already fetched:
// the cover is the painted sky for that city's condition right now, the
// table is its next 3 days, and the answer bubble ("Ще вали ли утре?") is
// worked out from tomorrow's forecast, never written by hand:
// - take tomorrow's wettest 3-hour reading;
// - 30% chance or more: "Да — до {pop}% вероятност около {час}.";
// - otherwise: "Не — утре е сухо, до {max}°."
//
// This part runs on the server. The section (heading, columns) is sent
// at once; the stage arrives when the cities' weather does
// (landing-streams.tsx), in a placeholder of the same height.
// OrbitStageFromData prepares the four scenarios as plain data;
// OrbitStage (browser) does the switching and the pause button.
// Under the stage: three columns, which replace the old feature chips.

import type { ReactNode } from "react"
import type { CityWeather } from "@/lib/landing-data"
import type { ForecastResponse } from "@/types/weather"
import { cityTime, cityToday, degrees, percent, weekdayName } from "@/lib/format"
import { skyFor, type SkyFamily } from "@/lib/sky"
import { Reveal } from "@/components/reveal"
import { revealStaggerMs } from "@/lib/motion"
import { OrbitStage, type OrbitScenario, type DayTag } from "./orbit-stage"

// The card's tabs, in this order (copy file: "G1 табове").
const ORBIT_CITIES = ["София", "Лондон", "Токио", "Дубай"]

// At or above this chance of rain, the answer is "Да".
const RAIN_THRESHOLD = 0.3

// The condition pill for a day, from its midday icon (copy file: "G1
// етикети на състояния"). A few clouds still reads as a sunny day.
const TAG_BY_FAMILY: Record<SkyFamily, DayTag> = {
  clear: { label: "Слънчево", tone: "sun" },
  partly: { label: "Слънчево", tone: "sun" },
  cloudy: { label: "Облачно", tone: "cloud" },
  rain: { label: "Дъжд", tone: "rain" },
  storm: { label: "Буря", tone: "storm" },
  snow: { label: "Сняг", tone: "snow" },
  fog: { label: "Мъгла", tone: "fog" },
}

const COLUMNS = [
  { title: "Времето сега", text: "Температура, усещане, влажност и вятър за всеки град в света." },
  { title: "Планирайте напред", text: "Почасова прогноза за 24 часа и дневна за 5 дни." },
  { title: "Вашите градове", text: "Запазените градове остават в акаунта Ви, на всяко устройство." },
]

export function OrbitSection({ stage }: { stage: ReactNode }) {
  return (
    <section className="page-container section-y overflow-x-clip">
      <Reveal>
        <h2 className="mx-auto max-w-[760px] text-center type-h2 text-balance text-foreground">
          Weatherly знае какво прави времето.
        </h2>
      </Reveal>

      {stage}

      <div className="mx-auto mt-28 grid max-w-[1000px] gap-8 sm:mt-32 md:grid-cols-3 md:gap-10">
        {COLUMNS.map((column, index) => (
          <Reveal key={column.title} delayMs={index * revealStaggerMs}>
            <h3 className="text-[16px] leading-6 font-semibold text-foreground">{column.title}</h3>
            <p className="mt-1 text-[16px] leading-6 text-muted">{column.text}</p>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

type OrbitDataProps = {
  cities: CityWeather[]
  forecasts: Record<string, ForecastResponse>
}

// The stage, once the data is here. Nothing if none of the four cities
// could be fetched.
export function OrbitStageFromData({ cities, forecasts }: OrbitDataProps) {
  const scenarios = ORBIT_CITIES.flatMap((name) => {
    const weather = cities.find((city) => city.name === name)?.weather
    const forecast = forecasts[name]
    return weather && forecast ? [toScenario(name, weather.icon, forecast)] : []
  })
  if (scenarios.length === 0) return null
  return (
    <div className="mt-12 sm:mt-16">
      <OrbitStage scenarios={scenarios} />
    </div>
  )
}

// The same space, empty, while the data is on its way.
export function OrbitStagePlaceholder() {
  return <div aria-hidden="true" className="mt-12 h-[440px] sm:mt-16 sm:h-[480px]" />
}

function toScenario(name: string, icon: string, forecast: ForecastResponse): OrbitScenario {
  const offset = forecast.timezoneOffset
  const today = cityToday(offset)
  const tomorrow = nextDate(today)

  const days = forecast.daily.slice(0, 3).map((day) => ({
    date: day.date,
    label: day.date === today ? "Днес" : weekdayName(day.date),
    tag: TAG_BY_FAMILY[skyFor(day.icon).family],
    range: `${degrees(day.minC)} / ${degrees(day.maxC)}`,
  }))

  const next = forecast.daily.find((day) => day.date === tomorrow)
  let answer: string | null = null
  if (next) {
    answer =
      next.maxPop >= RAIN_THRESHOLD
        ? `Да — до ${percent(next.maxPop)} вероятност около ${cityTime(next.maxPopTime, offset)}.`
        : `Не — утре е сухо, до ${degrees(next.maxC)}.`
  }

  return {
    name,
    icon,
    paint: skyFor(icon).paint,
    days,
    question: `Ще вали ли утре в ${name}?`,
    answer,
  }
}

// "2026-12-10" -> "2026-12-11"
function nextDate(dateKey: string): string {
  return new Date(Date.parse(`${dateKey}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
}
