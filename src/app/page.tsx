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
// - the marquee cities' and the three city cards' current weather
//   (lib/landing-data.ts).
// The weather requests are cached for 10 minutes and shared by every
// visitor, so the landing page costs the free quota almost
//   nothing however many people open it.
// All of it is fetched at the same time (Promise.all), not one after the
// other. If Sofia's data is missing, the part that needs it is left out:
// never a broken number.
//
// Stage 10 of the Day 5 build: everything down to the city cards is real.

import { createClient } from "@/lib/supabase/server"
import { fetchCurrentWeather, fetchForecast } from "@/lib/openweather"
import { CARD_CITIES, fetchCitiesWeather, MARQUEE_CITIES, SOFIA } from "@/lib/landing-data"
import { SiteHeader } from "@/components/site-header"
import { Hero } from "@/components/landing/hero"
import { ProductPanel } from "@/components/landing/product-panel"
import { CityMarquee } from "@/components/landing/city-marquee"
import { StatementSection } from "@/components/landing/statement-section"
import { BentoSection } from "@/components/landing/bento-section"
import { HowItWorks } from "@/components/landing/how-it-works"
import { SmoothScroll } from "@/components/landing/smooth-scroll"
import { NightStats } from "@/components/landing/night-stats"
import { CityCards } from "@/components/landing/city-cards"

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
    cardCities,
  ] = await Promise.all([
    supabase.auth.getUser(),
    fetchCurrentWeather(SOFIA),
    fetchForecast(SOFIA),
    fetchCitiesWeather(MARQUEE_CITIES),
    fetchCitiesWeather(CARD_CITIES),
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
        <NightStats />
        <CityCards cities={cardCities} />
      </main>
    </>
  )
}
