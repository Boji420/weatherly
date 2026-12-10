// Small line icons for the feature chips (build spec B4). Inline SVG in
// the text colour (currentColor): no icon package, per the project rules.
// All drawn on the same 24x24 grid with the same 1.6 stroke, so they look
// like one family.

import type { ReactNode } from "react"

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-[22px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export const FEATURE_ICONS = {
  thermometer: (
    <Icon>
      <path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0Z" />
      <path d="M12 16.5V9" />
    </Icon>
  ),
  feelsLike: (
    <Icon>
      <circle cx="12" cy="5" r="2" />
      <path d="M8 21l2-7-2-3 4-2 4 2-2 3 2 7" />
    </Icon>
  ),
  humidity: (
    <Icon>
      <path d="M12 3.5c3 3.6 6 6.9 6 10.5a6 6 0 0 1-12 0c0-3.6 3-6.9 6-10.5Z" />
      <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" />
    </Icon>
  ),
  wind: (
    <Icon>
      <path d="M3 9h11a2.5 2.5 0 1 0-2.5-2.5" />
      <path d="M3 13h15a2.5 2.5 0 1 1-2.5 2.5" />
      <path d="M3 17h7" />
    </Icon>
  ),
  hours: (
    <Icon>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Icon>
  ),
  days: (
    <Icon>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </Icon>
  ),
  rainMap: (
    <Icon>
      <path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20Z" />
      <path d="M9 4v13.5M15 6.5V20" />
    </Icon>
  ),
  favourites: (
    <Icon>
      <path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8Z" />
    </Icon>
  ),
  sync: (
    <Icon>
      <path d="M19.5 9A7.5 7.5 0 0 0 6 6.6L4.5 8" />
      <path d="M4.5 4v4h4" />
      <path d="M4.5 15A7.5 7.5 0 0 0 18 17.4l1.5-1.4" />
      <path d="M19.5 20v-4h-4" />
    </Icon>
  ),
  theme: (
    <Icon>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17a8.5 8.5 0 0 0 0-17Z" fill="currentColor" stroke="none" />
    </Icon>
  ),
} as const

export type FeatureIconName = keyof typeof FEATURE_ICONS
