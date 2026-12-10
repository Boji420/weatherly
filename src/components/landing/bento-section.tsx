// "Функции" (build spec B5): what Weatherly does, shown rather than
// listed. A two-tone intro, then a grid of six cards, each with the real
// component on its own sky:
//
//   desktop (3 columns)        tablet (2)          phone (1)
//   [ Времето сега   ][Търс]   [ Времето сега ]    one card per row
//   [24 ч][5 дни][Любими]      [Търс][24 ч]
//   [        Карта       ]     [5 дни][Любими]
//                              [    Карта     ]
//
// The header's "Функции" link jumps to this section, "Карта" to the map
// card. Every card opens the app: sign-up, or the dashboard when logged in.

import type { CityWeather } from "@/lib/landing-data"
import type { CurrentWeather, ForecastResponse } from "@/types/weather"
import { revealStaggerMs } from "@/lib/motion"
import { Reveal } from "@/components/reveal"
import { BentoCard } from "./bento-card"
import {
  DailyPreview,
  FavouritesPreview,
  HourlyPreview,
  MapPreview,
  NowPreview,
  SearchPreview,
} from "./bento-previews"

type BentoSectionProps = {
  current: CurrentWeather | null
  forecast: ForecastResponse | null
  // The fixed example favourites, with live weather.
  favourites: CityWeather[]
  isLoggedIn: boolean
}

export function BentoSection({ current, forecast, favourites, isLoggedIn }: BentoSectionProps) {
  const href = isLoggedIn ? "/dashboard" : "/signup"
  const sofia = current && forecast ? { current, forecast } : null
  // Today's high and low, widened to include the current reading (as in
  // the hero window).
  const today = forecast?.daily[0]
  const highC = current ? Math.max(current.tempC, today?.maxC ?? current.tempC) : 0
  const lowC = current ? Math.min(current.tempC, today?.minC ?? current.tempC) : 0

  const cards = [
    {
      title: "Времето сега",
      sky: "var(--bento-sunny)",
      span: "md:col-span-2",
      height: "h-[440px] md:h-[560px] lg:h-[640px]",
      preview: sofia && <NowPreview current={sofia.current} highC={highC} lowC={lowC} />,
    },
    {
      title: "Търсене на градове",
      sky: "var(--bento-blue)",
      span: "",
      height: "h-[400px] lg:h-[640px]",
      preview: <SearchPreview />,
    },
    {
      title: "24 часа",
      sky: "var(--bento-dawn)",
      span: "",
      height: "h-[400px] lg:h-[560px]",
      preview: sofia && <HourlyPreview {...sofia} />,
    },
    {
      title: "5 дни",
      sky: "var(--bento-day)",
      span: "",
      height: "h-[440px] lg:h-[560px]",
      preview: sofia && <DailyPreview {...sofia} />,
    },
    {
      title: "Любими",
      sky: "var(--bento-dusk)",
      span: "",
      height: "h-[440px] lg:h-[560px]",
      preview: favourites.length > 0 && <FavouritesPreview cities={favourites} />,
    },
  ]

  return (
    <section id="features" className="page-container section-y">
      <Reveal>
        <h2 className="max-w-[960px] type-statement text-pretty text-foreground">
          Всичко за времето. <span className="text-tone-2">На едно място, на всяко устройство.</span>
        </h2>
      </Reveal>
      <p className="sr-only">Примери от таблото на Weatherly с живи данни за София.</p>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:mt-16 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, index) => (
          // Cards in the same row arrive one after another, 80ms apart.
          <Reveal key={card.title} delayMs={(index % 3) * revealStaggerMs} className={card.span}>
            <BentoCard title={card.title} href={href} sky={card.sky} className={card.height}>
              {card.preview}
            </BentoCard>
          </Reveal>
        ))}
        <Reveal className="md:col-span-2 lg:col-span-3">
          <BentoCard id="map" title="Карта" href={href} sky="var(--bento-night)" className="h-[360px] lg:h-[440px]" fullBleed>
            <MapPreview cities={favourites} />
          </BentoCard>
        </Reveal>
      </div>
    </section>
  )
}
