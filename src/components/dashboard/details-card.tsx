"use client"

// "Подробности" (spec J8). The free API has no pressure trend, so the
// card shows three things it does have or can work out:
// - Видимост: from /weather, in km (OpenWeatherMap caps it at 10 km).
// - Облачност: cloud cover from /weather, in %.
// - Точка на оросяване: the dew point, CALCULATED from the temperature
//   and humidity with the Magnus formula (lib/astro.ts): the temperature
//   at which this air would start to form dew or fog.

import type { CurrentWeather } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { degrees, visibility } from "@/lib/format"
import { dewPointC } from "@/lib/astro"
import { SectionError } from "@/components/section-error"
import { DashCard } from "./dash-card"

const skeleton = "rounded-md bg-dash-raised motion-safe:animate-pulse"

export function DetailsCard({ state, onRetry }: { state: ApiState<CurrentWeather>; onRetry: () => void }) {
  const data = state.status === "loaded" ? state.data : null
  const dew = data ? dewPointC(data.tempC, data.humidity) : null
  return (
    <DashCard area="details" title="Подробности">
      {state.status === "error" ? (
        <SectionError message={state.message} onRetry={onRetry} />
      ) : (
        <dl className="flex flex-col">
          {state.status === "loading" && <span className="sr-only">Зареждане…</span>}
          <Row label="Видимост" value={data ? (data.visibilityM === null ? "—" : visibility(data.visibilityM)) : null} />
          <Row label="Облачност" value={data ? (data.cloudsPct === null ? "—" : `${data.cloudsPct}%`) : null} />
          <Row label="Точка на оросяване" value={data ? (dew === null ? "—" : degrees(dew)) : null} />
        </dl>
      )}
    </DashCard>
  )
}

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-center justify-between gap-3 border-dash-line py-1.5 text-[14px] not-first:border-t">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold tabular-nums">
        {value ?? <span aria-hidden="true" className={`block h-4 w-12 ${skeleton}`} />}
      </dd>
    </div>
  )
}
