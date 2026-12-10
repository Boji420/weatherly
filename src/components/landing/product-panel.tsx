// The hero's product panel (build spec B2, bottom part): a painted sky
// with a desktop window and a phone floating on it, both showing the real
// Part J dashboard (the same cards, sidebar, globe and chips) with live
// data: Sofia on screen, the three example cities in "Моите градове".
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
// gets smaller. Inside the window and phone, the dashboard is drawn at
// its real size and scaled to the frame (dash-preview.tsx, FitScale).
//
// Phones: the panel becomes 4:5, the window fills its width, the phone is
// hidden (spec).
//
// Entrance, once it scrolls into view: the panel fades up, the window
// rises 40px a moment later, then the phone slides in from the right
// 120ms after that.

import type { AirQuality } from "@/types/weather"
import { revealStaggerMs } from "@/lib/motion"
import { skyFor } from "@/lib/sky"
import { Reveal } from "@/components/reveal"
import { PaintedSky } from "./painted-sky"
import { DesktopDash, PhoneDash, DESKTOP_H, DESKTOP_W } from "./dash-preview"
import type { LandingCity } from "./bento-dash"

type ProductPanelProps = {
  // Sofia, the city on screen; the three example favourites; Sofia's air.
  active: LandingCity
  cities: LandingCity[]
  air: AirQuality | null
}

const WINDOW_DELAY_MS = revealStaggerMs // 80ms after the panel
const PHONE_DELAY_MS = WINDOW_DELAY_MS + 120 // spec: 120ms after the window
// The window's title bar, in the same design pixels as its content.
const BAR_H = 36

export function ProductPanel({ active, cities, air }: ProductPanelProps) {
  const sky = skyFor(active.weather.icon)

  return (
    <section className="page-container pb-24 sm:pb-32">
      <p className="sr-only">
        Преглед на таблото на Weatherly: времето в София сега, следващите 24 часа, 5 дни напред и качеството на въздуха.
      </p>
      <Reveal>
        <div
          aria-hidden="true"
          inert
          className="relative isolate flex aspect-[4/5] items-center justify-center overflow-hidden rounded-md sm:aspect-[16/9] sm:justify-start sm:pl-[4%]"
        >
          <PaintedSky paint={sky.paint} />

          <Reveal className="relative w-[92%] sm:w-[73%]" y="40px" delayMs={WINDOW_DELAY_MS}>
            <DesktopWindow active={active} cities={cities} air={air} />
          </Reveal>

          <Reveal
            className="absolute right-[4%] bottom-[8%] hidden w-[20.3%] sm:block"
            x="40px"
            y="0px"
            delayMs={PHONE_DELAY_MS}
          >
            <Phone active={active} cities={cities} />
          </Reveal>
        </div>
      </Reveal>
    </section>
  )
}

// A desktop window: a title bar, then the dashboard (designed at 1200 x
// 720, scaled to the window's width).
function DesktopWindow({ active, cities, air }: ProductPanelProps) {
  return (
    <div
      className="@container flex w-full flex-col overflow-hidden rounded-md bg-background shadow-window"
      style={{ aspectRatio: `${DESKTOP_W} / ${DESKTOP_H + BAR_H}` }}
    >
      {/* cqw: 1% of the window's width, so the bar scales with it. */}
      <div className="flex shrink-0 items-center gap-[0.7cqw] border-b border-border bg-surface px-[1.4cqw]" style={{ height: `${(BAR_H / DESKTOP_W) * 100}cqw` }}>
        <span className="size-[1cqw] rounded-pill bg-border-strong" />
        <span className="size-[1cqw] rounded-pill bg-border-strong" />
        <span className="size-[1cqw] rounded-pill bg-border-strong" />
      </div>
      <div className="relative min-h-0 flex-1">
        <DesktopDash active={active} cities={cities} air={air} />
      </div>
    </div>
  )
}

// A phone: the frame and the camera island; inside, the mobile dashboard
// (designed 375px wide, scaled to the screen; the bottom is cropped).
function Phone({ active, cities }: Omit<ProductPanelProps, "air">) {
  return (
    <div className="relative aspect-[260/540] w-full rounded-[15%/7.2%] bg-device-frame p-[3%] shadow-window">
      <div className="relative h-full overflow-hidden rounded-[12.5%/6%]">
        <PhoneDash active={active} cities={cities} />
        <div className="absolute top-[1.6%] left-1/2 h-[3.7%] w-[28%] -translate-x-1/2 rounded-pill bg-device-frame" />
      </div>
    </div>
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
