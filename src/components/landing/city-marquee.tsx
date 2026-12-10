// "Времето сега по света" (build spec B3): a strip of cities with their
// live temperature, drifting sideways forever. Vantage uses this place
// for customer logos; we have no customers to show, so it shows real
// weather instead.
//
// How the endless loop works, with no JavaScript:
// - The list is drawn TWICE, side by side, inside one long "track".
// - CSS slides the track left by exactly half its width (one copy),
//   then starts again. At that moment the second copy sits exactly where
//   the first one began, so the jump back is invisible.
// - The edges fade out (a mask), so cities appear and disappear softly.
// The second copy is hidden from screen readers so the cities are read
// once. A pause/play button next to the caption stops it for everyone
// (mouse, keyboard, touch — see marquee-controls.tsx); hovering also
// pauses it on mouse devices. With reduced motion it does not move at all.
//
// A server component: the temperatures arrive as props, already fetched
// on the server.

import type { CityWeather } from "@/lib/landing-data"
import { degrees } from "@/lib/format"
import { WeatherIcon } from "@/components/weather-ios/weather-icon"
import { MarqueeControls } from "@/components/landing/marquee-controls"

type CityMarqueeProps = {
  cities: CityWeather[]
}

export function CityMarquee({ cities }: CityMarqueeProps) {
  // Too few cities would leave a gap in the loop. Not expected (it would
  // mean most requests failed), but never draw a broken strip.
  if (cities.length < 4) return null

  return (
    <section aria-labelledby="marquee-caption" className="page-container pb-8">
      <MarqueeControls captionId="marquee-caption" caption="Времето сега по света">
        <div className="hairline" />
        <div className="marquee-mask overflow-hidden py-5">
          <div className="marquee-track flex w-max">
            <CityList cities={cities} />
            <CityList cities={cities} hidden />
          </div>
        </div>
        <div className="hairline" />
      </MarqueeControls>
    </section>
  )
}

function CityList({ cities, hidden = false }: CityMarqueeProps & { hidden?: boolean }) {
  return (
    // pr-12 = the same 48px gap after the last city as between the others,
    // so the seam between the two copies looks like any other gap.
    <ul className="flex shrink-0 items-center gap-12 pr-12" aria-hidden={hidden || undefined}>
      {cities.map(({ name, weather }) => (
        <li key={name} className="flex items-center gap-2.5 whitespace-nowrap">
          {/* The still icon: the strip itself already moves. Its words
              say the city and temperature; the icon adds the condition. */}
          <WeatherIcon icon={weather.icon} label={hidden ? "" : weather.description} className="size-7" />
          <span className="type-body-lg text-foreground">{name}</span>
          <span className="font-mono text-[15px] text-muted tabular-nums">{degrees(weather.tempC)}</span>
        </li>
      ))}
    </ul>
  )
}

// The strip's frame with an empty row, the same height as the real one,
// while the cities' weather is on its way.
export function CityMarqueePlaceholder() {
  return (
    <section aria-labelledby="marquee-caption" className="page-container pb-8">
      <MarqueeControls captionId="marquee-caption" caption="Времето сега по света">
        <div className="hairline" />
        <div className="py-5">
          <div className="h-7" />
        </div>
        <div className="hairline" />
      </MarqueeControls>
    </section>
  )
}
