// Small inline icons for the dashboard cards. currentColor, so they take
// the text colour around them (no icon package, CLAUDE.md).

import { WeatherIcon } from "@/components/weather-ios/weather-icon"

export function DropIcon() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
      <path d="M6 1.5S2.75 5.2 2.75 7.4a3.25 3.25 0 0 0 6.5 0C9.25 5.2 6 1.5 6 1.5Z" />
    </svg>
  )
}

// An arrow showing where the wind is GOING (review fix 1). OpenWeatherMap
// gives where it comes FROM (0° = from the north), so the arrow is drawn
// pointing up and turned by that angle + 180°.
export function WindArrow({ fromDegrees, className = "size-3.5" }: { fromDegrees: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      style={{ rotate: `${fromDegrees + 180}deg` }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 13.5V2.5M3.5 7 8 2.5 12.5 7" />
    </svg>
  )
}

// A small Meteocon on the dashboard's cards and sidebar (review fix 2).
// Meteocons draw clouds in white, which vanish on a white card, so in
// light mode each icon sits on a soft tinted circle with a faint shadow
// under the drawing (.dash-icon in globals.css). Dark mode: no circle.
export function DashWeatherIcon({ icon, label, size }: { icon: string; label: string; size: "sm" | "md" }) {
  return (
    <span className={`dash-icon grid shrink-0 place-items-center rounded-full ${size === "md" ? "size-10" : "size-8"}`}>
      <WeatherIcon icon={icon} label={label} className={size === "md" ? "size-9" : "size-7"} />
    </span>
  )
}
