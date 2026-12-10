// Every part of the landing page that needs live weather, each wrapped in
// its own <Suspense>. This is what lets the page start showing at once.
//
// How it works (React streaming): the server sends the page straight
// away, with a placeholder wherever a <Suspense> is still waiting. When
// that part's data arrives, the server sends its HTML down the same
// response and the browser swaps it in. So a slow OpenWeatherMap delays
// only these parts, never the header, the hero text or the buttons.
//
// Each placeholder is the same size as what replaces it (an empty line,
// an empty panel frame, an empty strip of measured height), so nothing
// on the page jumps when the data lands.
//
// The data comes from loadSofia() and loadCities() (lib/landing-data.ts):
// cached per page view, so the parts below share requests, and every
// request has a 4 s limit. A part whose data failed or was too slow keeps
// its size and either stays empty (the live lines) or says the weather
// service is unavailable (panel, curve): never a made-up number.

import { Suspense } from "react"
import { loadCities, loadSofia, loadSofiaAir, MARQUEE_CITIES, SOFIA } from "@/lib/landing-data"
import type { LandingCity } from "./bento-dash"
import { HeroLiveLine } from "./hero"
import { CtaLiveLine } from "./final-cta"
import { ProductPanel, ProductPanelPlaceholder } from "./product-panel"
import { CityMarquee, CityMarqueePlaceholder } from "./city-marquee"
import { OrbitStageFromData, OrbitStagePlaceholder } from "./orbit-section"
import { HourlyPreview } from "./dash-preview"
import { Reveal } from "@/components/reveal"
import { BentoSection } from "./bento-section"
import { GlobeFromData } from "./globe-section"
import { SkyWallStripFromData, SkyWallStripPlaceholder } from "./sky-wall"

// The bento's example favourites (Part F, item 9): fixed cities, live
// weather, taken from the marquee data so they cost no extra requests.
const EXAMPLE_FAVOURITES = ["София", "Пловдив", "Варна"]

// From BULGARIAN-COPY.md, "Услугата не отговаря".
const SERVICE_DOWN = "Услугата за времето е недостъпна в момента"

// --- Sofia -------------------------------------------------------------------

async function HeroLine() {
  const { current } = await loadSofia()
  return current && <HeroLiveLine sofia={current} />
}
export function HeroLiveLineStream() {
  // The hero reserves the line's height itself, so no placeholder needed.
  return (
    <Suspense fallback={null}>
      <HeroLine />
    </Suspense>
  )
}

async function CtaLine() {
  const { current } = await loadSofia()
  return current && <CtaLiveLine sofia={current} />
}
export function CtaLiveLineStream() {
  return (
    <Suspense fallback={null}>
      <CtaLine />
    </Suspense>
  )
}

async function Panel() {
  const [{ current, forecast }, { cities, forecasts }, air] = await Promise.all([loadSofia(), loadCities(), loadSofiaAir()])
  if (!current || !forecast) return <ProductPanelPlaceholder message={SERVICE_DOWN} />
  const sofia: LandingCity = { name: SOFIA.name, country: "BG", lat: SOFIA.lat, lon: SOFIA.lon, weather: current, forecast }
  // The example favourites: Sofia's own fresh data, then the others from
  // the marquee request (no extra calls). If those failed, Sofia alone.
  const others = cities.flatMap(({ name, weather }) => {
    const spot = MARQUEE_CITIES.find((city) => city.name === name)
    return name !== SOFIA.name && spot && EXAMPLE_FAVOURITES.includes(name)
      ? [{ name, country: "BG", lat: spot.lat, lon: spot.lon, weather, forecast: forecasts[name] ?? null }]
      : []
  })
  return <ProductPanel active={sofia} cities={[sofia, ...others]} air={air} />
}
export function ProductPanelStream() {
  return (
    <Suspense fallback={<ProductPanelPlaceholder />}>
      <Panel />
    </Suspense>
  )
}

async function Curve() {
  const { current, forecast } = await loadSofia()
  if (!current || !forecast) return <CurvePlaceholder message={SERVICE_DOWN} />
  return (
    <Reveal className="mt-14 sm:mt-20">
      <p className="type-eyebrow text-muted">Следващите 24 часа · София</p>
      <div className="mt-4">
        <HourlyPreview forecast={forecast} cityKey={`${SOFIA.lat},${SOFIA.lon}`} />
      </div>
    </Reveal>
  )
}
// Measured: the hourly block (label + card) is 287.5px tall on phones,
// 315px from 640px.
function CurvePlaceholder({ message }: { message?: string }) {
  return (
    <div
      aria-hidden={message ? undefined : true}
      className="mt-14 flex h-[287.5px] items-center justify-center text-center text-[14px] text-muted sm:mt-20 sm:h-[315px]"
    >
      {message && <p role="status">{message}</p>}
    </div>
  )
}
export function CurveStream() {
  return (
    <Suspense fallback={<CurvePlaceholder />}>
      <Curve />
    </Suspense>
  )
}

// --- Sofia + the 12 cities ------------------------------------------------------

async function Bento({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [{ current, forecast }, { cities, forecasts }, air] = await Promise.all([loadSofia(), loadCities(), loadSofiaAir()])
  return (
    <BentoSection
      current={current}
      forecast={forecast}
      favourites={cities.filter((city) => EXAMPLE_FAVOURITES.includes(city.name))}
      forecasts={forecasts}
      air={air}
      isLoggedIn={isLoggedIn}
    />
  )
}
export function BentoStream({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    // The cards have fixed heights, so the bento without data (empty
    // previews) is exactly the same size.
    <Suspense
      fallback={<BentoSection current={null} forecast={null} favourites={[]} forecasts={{}} air={null} isLoggedIn={isLoggedIn} />}
    >
      <Bento isLoggedIn={isLoggedIn} />
    </Suspense>
  )
}

// --- The 12 cities ---------------------------------------------------------------

async function Marquee() {
  const { cities } = await loadCities()
  return <CityMarquee cities={cities} />
}
export function MarqueeStream() {
  return (
    <Suspense fallback={<CityMarqueePlaceholder />}>
      <Marquee />
    </Suspense>
  )
}

async function Orbit() {
  const { cities, forecasts } = await loadCities()
  return <OrbitStageFromData cities={cities} forecasts={forecasts} />
}
export function OrbitStageStream() {
  return (
    <Suspense fallback={<OrbitStagePlaceholder />}>
      <Orbit />
    </Suspense>
  )
}

async function Globe() {
  const { cities } = await loadCities()
  return <GlobeFromData cities={cities} />
}
export function GlobeStream() {
  // The globe window has a fixed height of its own: it waits empty.
  return (
    <Suspense fallback={null}>
      <Globe />
    </Suspense>
  )
}

async function Wall() {
  const { cities, forecasts } = await loadCities()
  return <SkyWallStripFromData cities={cities} forecasts={forecasts} />
}
export function SkyWallStripStream() {
  return (
    <Suspense fallback={<SkyWallStripPlaceholder />}>
      <Wall />
    </Suspense>
  )
}
