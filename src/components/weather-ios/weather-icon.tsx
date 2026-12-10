// A Meteocons weather icon for an OpenWeatherMap icon code ("04n").
//
// The files are plain SVG images in public/icons/meteocons/ (MIT licence,
// credited in the footer and README). Two versions of each:
// - animated/: gently moving (rays turning, rain falling)
// - still/: the same picture, not moving
// With `animated`, a <picture> lets the BROWSER choose: visitors whose
// system asks for reduced motion get the still file, everyone else the
// animated one. No JavaScript involved.

import { meteoconName } from "@/lib/sky"

type WeatherIconProps = {
  icon: string
  // Text for screen readers. "" when the words next to the icon already
  // say the same thing, so it isn't read twice.
  label: string
  className?: string
  animated?: boolean
}

export function WeatherIcon({ icon, label, className = "", animated = false }: WeatherIconProps) {
  const name = meteoconName(icon)
  const still = `/icons/meteocons/still/${name}.svg`

  // Plain <img>, not next/image: these are tiny vector files that the
  // image optimiser can't make any smaller.
  if (!animated) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={still} alt={label} className={className} decoding="async" />
  }
  return (
    <picture>
      <source srcSet={still} media="(prefers-reduced-motion: reduce)" />
      <img src={`/icons/meteocons/animated/${name}.svg`} alt={label} className={className} decoding="async" />
    </picture>
  )
}
