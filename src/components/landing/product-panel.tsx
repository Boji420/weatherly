// The hero's product panel (build spec B2, bottom part): a painted sky
// with a desktop window and a phone floating on it, both showing the real
// weather components with Sofia's live data.
//
// A SHOWCASE, not the app (Part F, item 9): everything in it is
// decoration. `inert` makes it unreachable by keyboard and `aria-hidden`
// hides it from screen readers; one visually hidden sentence describes it
// instead.
//
// Sizes at full width (1280 container): panel 1280x720, phone 260x540
// (spec). The window is 73% wide (~935px, the spec says 1040) and sits to
// the left, so the phone stands BESIDE it instead of covering its right
// column of real data. They are written as percentages and
// aspect ratios, so the whole picture keeps its proportions as the screen
// gets smaller. Inside the window and phone, the content is "scaled
// preview" (globals.css section 8): it shrinks with its frame.
//
// Phones: the panel becomes 4:5, the window fills its width, the phone is
// hidden (spec).
//
// Entrance, once it scrolls into view: the panel fades up, the window
// rises 40px a moment later, then the phone slides in from the right
// 120ms after that. The big temperatures count up from 0°.

import type { CurrentWeather, ForecastResponse } from "@/types/weather"
import { revealStaggerMs } from "@/lib/motion"
import { skyFor, skyGradient, type Sky } from "@/lib/sky"
import { Reveal } from "@/components/reveal"
import { CurrentSummary } from "@/components/weather-ios/current-summary"
import { DailyGlass } from "@/components/weather-ios/daily-glass"
import { DetailTiles } from "@/components/weather-ios/detail-tiles"
import { HourlyGlass } from "@/components/weather-ios/hourly-glass"
import { PaintedSky } from "./painted-sky"

type ProductPanelProps = {
  current: CurrentWeather
  forecast: ForecastResponse
}

const WINDOW_DELAY_MS = revealStaggerMs // 80ms after the panel
const PHONE_DELAY_MS = WINDOW_DELAY_MS + 120 // spec: 120ms after the window

export function ProductPanel({ current, forecast }: ProductPanelProps) {
  const sky = skyFor(current.icon)
  // Today's high and low: from the forecast for today, widened to include
  // the current reading (the forecast for "today" only covers the hours
  // that are still ahead).
  const today = forecast.daily[0]
  const highC = Math.max(current.tempC, today?.maxC ?? current.tempC)
  const lowC = Math.min(current.tempC, today?.minC ?? current.tempC)
  const data = { current, forecast, highC, lowC, sky }

  return (
    <section className="page-container pb-24 sm:pb-32">
      <p className="sr-only">
        Преглед на таблото на Weatherly: времето в София сега, следващите 24 часа и 5 дни напред.
      </p>
      <Reveal>
        <div
          aria-hidden="true"
          inert
          className="relative isolate flex aspect-[4/5] items-center justify-center overflow-hidden rounded-md sm:aspect-[16/9] sm:justify-start sm:pl-[4%]"
        >
          <PaintedSky paint={sky.paint} />

          <Reveal className="relative w-[92%] sm:w-[73%]" y="40px" delayMs={WINDOW_DELAY_MS}>
            <DesktopWindow {...data} />
          </Reveal>

          <Reveal
            className="absolute right-[4%] bottom-[8%] hidden w-[20.3%] sm:block"
            x="40px"
            y="0px"
            delayMs={PHONE_DELAY_MS}
          >
            <Phone {...data} />
          </Reveal>
        </div>
      </Reveal>
    </section>
  )
}

type PreviewData = {
  current: CurrentWeather
  forecast: ForecastResponse
  highC: number
  lowC: number
  sky: Sky
}

// The dashboard in a desktop window, designed at 1040 x 600.
function DesktopWindow({ current, forecast, highC, lowC, sky }: PreviewData) {
  return (
    // @container: lets the inside measure itself against this box's width.
    <div className="@container aspect-[1040/600] w-full overflow-hidden rounded-md bg-background shadow-window">
      {/* 1040 design px = 260 Tailwind steps, so one step = 100cqw / 260. */}
      <div className="flex h-full flex-col [--spacing:calc(100cqw/260)]">
        <div className="flex h-9 shrink-0 items-center border-b border-border bg-surface px-4">
          <span className="flex gap-2">
            <span className="size-3 rounded-pill bg-border-strong" />
            <span className="size-3 rounded-pill bg-border-strong" />
            <span className="size-3 rounded-pill bg-border-strong" />
          </span>
          <span className="flex-1 pr-15 text-center fs-13 font-medium text-muted">Weatherly — Табло</span>
        </div>

        <div className="relative flex-1 p-6" style={{ backgroundImage: skyGradient(sky) }}>
          {/* Dark mode: the same sky, deeper (spec: "deeper sky gradients"). */}
          <div className="pointer-events-none absolute inset-0 dark:bg-background/25" />
          <div className="relative">
            <div className="glass flex h-10 w-72 items-center gap-2 radius-12 px-3.5 fs-15 text-muted">
              <SearchIcon />
              Търсене на градове
            </div>

            <div className="mt-5 grid grid-cols-[1fr_calc(var(--spacing)*100)] gap-5">
              <div className="flex flex-col justify-between gap-5">
                <CurrentSummary
                  city="София"
                  tempC={current.tempC}
                  description={current.description}
                  highC={highC}
                  lowC={lowC}
                  size="lg"
                  countUpOnView
                />
                <HourlyGlass
                  now={current}
                  hours={forecast.hourly}
                  timezoneOffset={forecast.timezoneOffset}
                  count={8}
                  size="lg"
                />
              </div>
              <div className="flex flex-col gap-4">
                <DailyGlass
                  days={forecast.daily}
                  nowTempC={current.tempC}
                  timezoneOffset={forecast.timezoneOffset}
                  count={5}
                  size="lg"
                />
                <DetailTiles feelsLikeC={current.feelsLikeC} humidity={current.humidity} windMs={current.windMs} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// The mobile dashboard in a phone frame, designed at 260 x 540.
function Phone({ current, forecast, highC, lowC, sky }: PreviewData) {
  return (
    <div className="@container w-full">
      {/* 260 design px = 65 Tailwind steps. */}
      <div className="relative aspect-[260/540] radius-40 bg-device-frame p-2 shadow-window [--spacing:calc(100cqw/65)]">
        <div className="relative h-full overflow-hidden radius-32" style={{ backgroundImage: skyGradient(sky) }}>
          <div className="pointer-events-none absolute inset-0 dark:bg-background/25" />
          {/* The camera "island" at the top of the screen. */}
          <div className="absolute top-2 left-1/2 h-5 w-18 -translate-x-1/2 radius-10 bg-device-frame" />
          <div className="relative flex flex-col gap-3 px-3 pt-11">
            <div className="flex justify-center text-center">
              <CurrentSummary
                city="София"
                tempC={current.tempC}
                description={current.description}
                highC={highC}
                lowC={lowC}
                size="sm"
                countUpOnView
              />
            </div>
            <HourlyGlass now={current} hours={forecast.hourly} timezoneOffset={forecast.timezoneOffset} count={5} size="sm" />
            <DailyGlass
              days={forecast.daily}
              nowTempC={current.tempC}
              timezoneOffset={forecast.timezoneOffset}
              count={4}
              size="sm"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="7" cy="7" r="4.75" />
      <path d="m10.5 10.5 3.25 3.25" />
    </svg>
  )
}

// Shown while Sofia's data is on its way: the panel's empty frame, the
// same size as the real one, so the page below doesn't move when it
// arrives. If Sofia's data failed or took longer than 4 s, the same frame
// stays and says so in words (`message`): never a made-up number.
export function ProductPanelPlaceholder({ message }: { message?: string }) {
  return (
    <section aria-hidden={message ? undefined : true} className="page-container pb-24 sm:pb-32">
      <div className="flex aspect-[4/5] items-center justify-center rounded-md bg-surface p-6 text-center text-[14px] text-muted sm:aspect-[16/9]">
        {message && <p role="status">{message}</p>}
      </div>
    </section>
  )
}
