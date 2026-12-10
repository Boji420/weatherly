// The landing page at "/": the public front door. Its one job is to get
// a visitor to sign up.
//
// A server component. Everything it needs is fetched HERE, on the server,
// before the HTML is sent (build spec Part F, item 4):
// - who the visitor is: getUser() verifies the cookie with Supabase, never
//   just trusting it, so a logged-in visitor gets "Към таблото" with no
//   flash of the wrong buttons;
// - Sofia's current weather and forecast, for the hero's live line and
//   the product panel;
// - the current weather AND the forecast of the 12 marquee cities
//   (lib/landing-data.ts), which also fill the sky wall.
// The weather requests are cached for 10 minutes and shared by every
// visitor: at most 24 OpenWeatherMap calls per 10 minutes in total
// (Sofia's two are the same requests as the hero's),
// however many people open the page. All of it is fetched at the same
// time (Promise.all), not one after the other. If a piece is missing, the
// part that needs it is left out: never a broken number.
//
// The page, top to bottom (build spec Part B):
// header · hero · product panel · city marquee · orbit · statement + 24h curve ·
// bento "Функции" · "Как работи" · night stats · sky wall · final CTA ·
// footer. Lenis smooth scrolling (SmoothScroll) runs on this page only.

import { createClient } from "@/lib/supabase/server"
import { fetchCurrentWeather, fetchForecast } from "@/lib/openweather"
import { fetchCitiesForecast, fetchCitiesWeather, MARQUEE_CITIES, SOFIA } from "@/lib/landing-data"
import { SiteHeader } from "@/components/site-header"
import { Hero } from "@/components/landing/hero"
import { ProductPanel } from "@/components/landing/product-panel"
import { CityMarquee } from "@/components/landing/city-marquee"
import { OrbitSection } from "@/components/landing/orbit-section"
import { StatementSection } from "@/components/landing/statement-section"
import { BentoSection } from "@/components/landing/bento-section"
import { HowItWorks } from "@/components/landing/how-it-works"
import { SmoothScroll } from "@/components/landing/smooth-scroll"
import { GlobeSection } from "@/components/landing/globe-section"
import { NightStats } from "@/components/landing/night-stats"
import { SkyWall } from "@/components/landing/sky-wall"
import { FinalCta } from "@/components/landing/final-cta"
import { SiteFooter } from "@/components/site-footer"

// The bento's example favourites (Part F, item 9): fixed cities, live
// weather, taken from the marquee data so they cost no extra requests.
const EXAMPLE_FAVOURITES = ["София", "Пловдив", "Варна"]

export default async function Home() {
  const supabase = await createClient()
  const [
    {
      data: { user },
    },
    sofia,
    sofiaForecast,
    marqueeCities,
    cityForecasts,
  ] = await Promise.all([
    supabase.auth.getUser(),
    fetchCurrentWeather(SOFIA),
    fetchForecast(SOFIA),
    fetchCitiesWeather(MARQUEE_CITIES),
    fetchCitiesForecast(MARQUEE_CITIES),
  ])

  return (
    <>
      <SiteHeader variant="landing" isLoggedIn={user !== null} />
      <SmoothScroll />
      <main className="flex-1">
        <Hero sofia={sofia.ok ? sofia.data : null} isLoggedIn={user !== null} />
        {sofia.ok && sofiaForecast.ok && (
          <ProductPanel current={sofia.data} forecast={sofiaForecast.data} />
        )}
        <CityMarquee cities={marqueeCities} />
        <OrbitSection cities={marqueeCities} forecasts={cityForecasts} />
        <StatementSection
          current={sofia.ok ? sofia.data : null}
          forecast={sofiaForecast.ok ? sofiaForecast.data : null}
        />
        <BentoSection
          current={sofia.ok ? sofia.data : null}
          forecast={sofiaForecast.ok ? sofiaForecast.data : null}
          favourites={marqueeCities.filter((city) => EXAMPLE_FAVOURITES.includes(city.name))}
          isLoggedIn={user !== null}
        />
        <HowItWorks />
        <GlobeSection cities={marqueeCities} />
        <NightStats />
        <SkyWall cities={marqueeCities} forecasts={cityForecasts} isLoggedIn={user !== null} />
        <FinalCta sofia={sofia.ok ? sofia.data : null} isLoggedIn={user !== null} />
      </main>
      <SiteFooter />
    </>
  )
}
