// The top of the landing page (build spec B2, top part): live line,
// headline, one sentence, the sign-up button with its cost beside it,
// and the sky ribbon behind it all.
//
// A server component: it receives Sofia's weather and whether the visitor
// is logged in from the page, which fetched both on the server. So the
// first HTML already has the real temperature and the right buttons.
//
// If Sofia's weather could not be fetched, `sofia` is null and the live
// line is simply left out (Part F, item 4): never a broken number.

import { degreesOneDecimal } from "@/lib/format"
import type { CurrentWeather } from "@/types/weather"
import { SkyRibbon } from "./sky-ribbon"
import { SofiaClock } from "./sofia-clock"
import { CtaButtons } from "./cta-buttons"

type HeroProps = {
  sofia: CurrentWeather | null
  isLoggedIn: boolean
}

export function Hero({ sofia, isLoggedIn }: HeroProps) {
  return (
    // `isolate` keeps the ribbon (z -10) and the headline's colour blend
    // inside this section, so they never mix with anything else on the page.
    <section className="relative isolate">
      <SkyRibbon />

      <div className="page-container flex flex-col items-center pt-16 pb-20 text-center sm:pt-28 sm:pb-24">
        <div className="flex max-w-[880px] flex-col items-center">
          {sofia && (
            <p className="mb-6 font-mono text-[14px] text-muted">
              Сега в София ·{" "}
              <span className="text-foreground">{degreesOneDecimal(sofia.tempC)}</span> ·{" "}
              <span className="text-foreground">
                <SofiaClock />
              </span>
            </p>
          )}

          <h1 className="type-h1 headline-ink text-balance">
            Времето,{" "}
            <span className="keyword-chip">
              <span className="text-sky-gradient">ясно</span>
            </span>{" "}
            и{" "}
            <span className="keyword-chip">
              <span className="text-sky-gradient">красиво</span>
            </span>
            ,{/* Desktop: break after the comma, keeping both chips on line
                one. Phones: no forced break; text-balance evens the lines. */}
            <br className="hidden sm:inline" /> за всеки град.
          </h1>

          <p className="mt-6 max-w-[680px] type-lead text-pretty text-muted">
            Текущото време, следващите 24 часа и 5 дни напред — плюс любимите Ви
            градове, запазени в акаунта Ви.
          </p>

          <div className="mt-10 w-full">
            <CtaButtons isLoggedIn={isLoggedIn} />
          </div>
          {/* The action and its cost in the same frame. */}
          {!isLoggedIn && <p className="mt-4 type-small text-muted">Безплатно, без карта</p>}
        </div>
      </div>
    </section>
  )
}
