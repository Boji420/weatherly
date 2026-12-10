// The last ask before the footer (build spec B9): one big line with the
// same keyword chip as the hero, the same buttons, and the live Sofia
// line again, now saying how fresh the reading is.
//
// "В София е 14:32:07 и 3,4°. Последно измерване: преди 12 мин."
// The clock ticks every second; the minutes count from the time the
// reading was actually taken (Part F, item 7). The line streams in like
// the hero's (landing-streams.tsx), in a space reserved from the start;
// if Sofia's weather fails or is too slow, it stays empty.

import type { ReactNode } from "react"
import type { CurrentWeather } from "@/types/weather"
import { degreesOneDecimal } from "@/lib/format"
import { Reveal } from "@/components/reveal"
import { CtaButtons } from "./cta-buttons"
import { MinutesAgo } from "./minutes-ago"
import { SofiaClock } from "./sofia-clock"

type FinalCtaProps = {
  liveLine: ReactNode
  isLoggedIn: boolean
}

export function FinalCta({ liveLine, isLoggedIn }: FinalCtaProps) {
  return (
    <section className="page-container section-y flex flex-col items-center border-t border-border text-center">
      <Reveal>
        <h2 className="type-display text-balance text-foreground">
          Вземете{" "}
          <span className="keyword-chip">
            <span className="text-sky-gradient">времето</span>
          </span>{" "}
          под контрол.
        </h2>
      </Reveal>

      <div className="mt-10 w-full">
        <CtaButtons isLoggedIn={isLoggedIn} />
      </div>

      {/* Two lines reserved on phones (it wraps there), one from 640px. */}
      <p className="mt-8 min-h-[2lh] max-w-[560px] font-mono text-[14px] text-balance text-muted sm:min-h-lh">
        {liveLine}
      </p>
    </section>
  )
}

// The line's words, once Sofia's reading is here.
export function CtaLiveLine({ sofia }: { sofia: CurrentWeather }) {
  return (
    <>
      В София е{" "}
      <span className="text-foreground">
        <SofiaClock />
      </span>{" "}
      и <span className="text-foreground">{degreesOneDecimal(sofia.tempC)}</span>. Последно измерване: преди{" "}
      <span className="text-foreground">
        <MinutesAgo observedAt={sofia.observedAt} />
      </span>{" "}
      мин.
    </>
  )
}
