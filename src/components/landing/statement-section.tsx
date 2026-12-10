// "Една прогноза, която се чете с един поглед." (build spec B4): a
// two-tone statement and Sofia's real 24-hour curve. (The feature chip
// rows that were under the curve are gone: the orbit section's three
// columns, spec G1, say the same thing.)

import type { CurrentWeather, ForecastResponse } from "@/types/weather"
import { Reveal } from "@/components/reveal"
import { TemperatureCurve } from "./temperature-curve"

type StatementSectionProps = {
  // Null when Sofia's data could not be fetched: the curve is left out,
  // the statement still shows.
  current: CurrentWeather | null
  forecast: ForecastResponse | null
}

export function StatementSection({ current, forecast }: StatementSectionProps) {
  return (
    <section className="page-container section-y">
      <Reveal>
        {/* Two tones: the claim, then its proof in a quieter colour. */}
        <h2 className="max-w-[960px] type-statement text-pretty text-foreground">
          Една прогноза, която се чете с един поглед.{" "}
          <span className="text-tone-2">Температура, валежи и вятър — събрани на едно място.</span>
        </h2>
      </Reveal>

      {current && forecast && (
        <div className="mt-14 sm:mt-20">
          <TemperatureCurve current={current} forecast={forecast} />
        </div>
      )}
    </section>
  )
}
