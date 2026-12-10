// "Функции" (build spec B5, K): what Weatherly does, shown rather than
// listed. A two-tone intro, then a grid of six cards, each with a REAL
// dashboard card (Part J) on its own sky. Every card opens a detail panel
// (spec K): heading, text, a checklist of features we really have, the
// sign-up / login buttons, and two big tiles with the real cards again.
//
//   desktop (3 columns)        tablet (2)          phone (1)
//   [ Времето сега   ][Търс]   [ Времето сега ]    one card per row
//   [24 ч][5 дни][Любими]      [Търс][24 ч]
//   [        Карта       ]     [5 дни][Любими]
//                              [    Карта     ]
//
// All words are from BULGARIAN-COPY.md, "Bento панели". The example
// cities (София, Пловдив, Варна) are fixed, never a real user's list;
// their weather is live.

import type { ReactNode } from "react"
import type { CityWeather } from "@/lib/landing-data"
import { MARQUEE_CITIES, SOFIA } from "@/lib/landing-data"
import type { AirQuality, CurrentWeather, ForecastResponse } from "@/types/weather"
import { revealStaggerMs } from "@/lib/motion"
import { Reveal } from "@/components/reveal"
import { BentoCard, type BentoPanelContent } from "./bento-card"
import { MapIllustration } from "./map-illustration"
import {
  AirDash,
  CitiesDash,
  DailyDash,
  DetailsDash,
  HourlyDash,
  NowDash,
  SearchDash,
  SunMoonDash,
  WindDash,
  type LandingCity,
} from "./bento-dash"

type BentoSectionProps = {
  current: CurrentWeather | null
  forecast: ForecastResponse | null
  // The fixed example favourites, with live weather.
  favourites: CityWeather[]
  // Their forecasts, by city name.
  forecasts: Record<string, ForecastResponse>
  air: AirQuality | null
  isLoggedIn: boolean
}

type Card = {
  title: string
  sky: string
  span: string
  height: string
  preview: ReactNode
  panel: BentoPanelContent
}

export function BentoSection({ current, forecast, favourites, forecasts, air, isLoggedIn }: BentoSectionProps) {
  const sofia: LandingCity | null = current ? { name: SOFIA.name, country: "BG", lat: SOFIA.lat, lon: SOFIA.lon, weather: current, forecast } : null
  const examples: LandingCity[] = favourites.flatMap(({ name, weather }) => {
    const spot = MARQUEE_CITIES.find((city) => city.name === name)
    return spot ? [{ name, country: "BG", lat: spot.lat, lon: spot.lon, weather, forecast: forecasts[name] ?? null }] : []
  })
  const plovdiv = examples.find((city) => city.name === "Пловдив") ?? null

  const cards: Card[] = [
    {
      title: "Времето сега",
      sky: "var(--bento-sunny)",
      span: "md:col-span-2",
      height: "h-[440px] md:h-[560px] lg:h-[640px]",
      preview: sofia && <NowDash city={sofia} width={420} fitHeight />,
      panel: {
        heading: "Времето сега, с един поглед.",
        text: "Температура, усещане, влажност, вятър и налягане за всеки град — на фона на небе, което следва истинското време и часа там.",
        checklist: ["Живи данни от OpenWeatherMap", "Небе според времето и часа", "Изречение за следващите часове", "Ново измерване, ако старото е на повече от час"],
        visual: { tiles: [sofia && <NowDash city={sofia} width={400} fill />, sofia && <DetailsDash city={sofia} width={200} fill />] },
      },
    },
    {
      title: "Търсене на градове",
      sky: "var(--bento-blue)",
      span: "",
      height: "h-[400px] lg:h-[640px]",
      preview: <SearchDash width={340} fitHeight />,
      panel: {
        heading: "Намерете всеки град.",
        text: "Започнете да пишете и Weatherly предлага градове още от първите букви — на български, от София до Сидни.",
        checklist: ["Подсказки, докато пишете", "Имена на градовете на български", "Работи с клавиатурата", "Ясно съобщение, ако град не е намерен"],
        visual: { tiles: [<SearchDash key="search" width={380} fill />, plovdiv && <NowDash city={plovdiv} width={300} fill />] },
      },
    },
    {
      title: "24 часа",
      sky: "var(--bento-dawn)",
      span: "",
      height: "h-[400px] lg:h-[560px]",
      preview: sofia && <HourlyDash city={sofia} width={440} fitHeight />,
      panel: {
        heading: "Следващите 24 часа.",
        text: "Температура, икона и вероятност за валеж на всеки 3 часа, с крива, която показва накъде отива денят.",
        checklist: ["Стъпка от 3 часа", "Вероятност за валеж", "Крива на температурата", "Местно време на града"],
        visual: { tiles: [sofia && <HourlyDash city={sofia} width={480} fill />, sofia && <WindDash city={sofia} width={230} stacked fill />] },
      },
    },
    {
      title: "5 дни",
      sky: "var(--bento-day)",
      span: "",
      height: "h-[440px] lg:h-[560px]",
      preview: sofia && <DailyDash city={sofia} width={380} fitHeight />,
      panel: {
        heading: "Петдневна прогноза.",
        text: "Минимум и максимум за всеки ден, с цветна лента, която показва колко топло или студено ще бъде спрямо цялата седмица.",
        checklist: ["Минимум и максимум", "Цветна лента на температурата", "Вероятност за валеж", "Изгрев, залез и фаза на луната за днес"],
        visual: { tiles: [sofia && <DailyDash city={sofia} width={400} fill />, sofia && <SunMoonDash city={sofia} width={250} fill />] },
      },
    },
    {
      title: "Любими",
      sky: "var(--bento-dusk)",
      span: "",
      height: "h-[440px] lg:h-[560px]",
      preview: examples.length > 0 && <CitiesDash cities={examples} width={280} fitHeight />,
      panel: {
        heading: "Вашите градове, винаги под ръка.",
        text: "Запазете градовете, които следите. Те Ви чакат при всяко влизане — на телефона и на компютъра.",
        checklist: ["Запазване с една звезда", "Пазят се в профила Ви", "Достъпни от всяко устройство", "Глобус, който се обръща към избрания град"],
        visual: { tiles: [examples.length > 0 && <CitiesDash cities={examples} globe width={280} fill />, air && <AirDash air={air} width={240} fill />] },
      },
    },
  ]

  const mapPanel: BentoPanelContent = {
    heading: "Времето върху картата.",
    text: "Температура, валежи и вятър върху жива карта на Ventusky, центрирана върху избрания от Вас град.",
    checklist: ["Три слоя: температура, валежи, вятър", "Центрира се върху избрания град", "Увеличаване и местене", "Карта от Ventusky"],
    visual: {
      map: <MapIllustration cities={favourites} interactive />,
      caption: "Истинската карта е в таблото. Карта: Ventusky.",
    },
  }

  return (
    <section id="features" className="page-container section-y">
      <Reveal>
        <h2 className="max-w-[960px] type-statement text-pretty text-foreground">
          Всичко за времето. <span className="text-tone-2">На едно място, на всяко устройство.</span>
        </h2>
      </Reveal>
      <p className="sr-only">Примери от таблото на Weatherly.</p>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:mt-16 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, index) => (
          // Cards in the same row arrive one after another, 80ms apart.
          <Reveal key={card.title} delayMs={(index % 3) * revealStaggerMs} className={card.span}>
            <BentoCard title={card.title} sky={card.sky} className={card.height} isLoggedIn={isLoggedIn} panel={card.panel}>
              {card.preview}
            </BentoCard>
          </Reveal>
        ))}
        <Reveal className="md:col-span-2 lg:col-span-3">
          <BentoCard
            id="map"
            title="Карта"
            sky="var(--bento-night)"
            className="h-[360px] lg:h-[440px]"
            fullBleed
            isLoggedIn={isLoggedIn}
            panel={mapPanel}
          >
            <MapIllustration cities={favourites} />
          </BentoCard>
        </Reveal>
      </div>
    </section>
  )
}
