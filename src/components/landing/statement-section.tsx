// "Една прогноза, която се чете с един поглед." (build spec B4): a
// two-tone statement, Sofia's real 24-hour curve, and the feature chips.

import type { CurrentWeather, ForecastResponse } from "@/types/weather"
import { Reveal } from "@/components/reveal"
import { TemperatureCurve } from "./temperature-curve"
import { FeatureRows } from "./feature-rows"

type StatementSectionProps = {
  // Null when Sofia's data could not be fetched: the curve is left out,
  // the statement and the chips still show.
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

      <div className="mt-16 sm:mt-24">
        <FeatureRows />
      </div>
    </section>
  )
}
