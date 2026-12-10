// Three small glass tiles: "Усеща се като", "Влажност", "Вятър"
// (spec DESIGN DIRECTION, dashboard item 6). Labels from
// BULGARIAN-COPY.md, values from the current reading.

import { degrees, windSpeed } from "@/lib/format"

type DetailTilesProps = {
  feelsLikeC: number
  humidity: number
  windMs: number
  className?: string
}

export function DetailTiles({ feelsLikeC, humidity, windMs, className = "" }: DetailTilesProps) {
  const tiles = [
    { label: "Усеща се като", value: degrees(feelsLikeC) },
    { label: "Влажност", value: `${humidity}%` },
    { label: "Вятър", value: windSpeed(windMs) },
  ]
  return (
    <dl className={`grid grid-cols-3 gap-3 ${className}`}>
      {tiles.map((tile) => (
        <div key={tile.label} className="glass radius-16 p-3 text-foreground">
          <dt className="whitespace-nowrap fs-11 font-semibold tracking-[0.03em] text-muted uppercase">{tile.label}</dt>
          <dd className="mt-1.5 fs-24 font-medium tracking-[-0.02em]">{tile.value}</dd>
        </div>
      ))}
    </dl>
  )
}
