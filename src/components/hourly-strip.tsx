// The next 24 hours: 8 readings, 3 hours apart, in a row that scrolls
// sideways when it does not fit (always on a phone).
//
// Times are the CITY's local time, not the visitor's: Tokyo's forecast
// says what the clock in Tokyo will read. See lib/format.ts for how.

import Image from "next/image"
import type { ForecastResponse, HourlyBlock } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { SectionError } from "@/components/section-error"
import { cityTime, degrees, percent } from "@/lib/format"

type Props = { state: ApiState<ForecastResponse>; onRetry: () => void }

export function HourlyStrip({ state, onRetry }: Props) {
  return (
    <section
      aria-labelledby="hourly-heading"
      aria-busy={state.status === "loading"}
      className="rounded-2xl border border-foreground/10 p-5 sm:p-6"
    >
      <h2 id="hourly-heading" className="text-lg font-semibold">
        Следващите 24 часа
      </h2>
      <div className="mt-4">
        {state.status === "loading" && <StripSkeleton />}
        {state.status === "error" && (
          <SectionError message={state.message} onRetry={onRetry} />
        )}
        {state.status === "loaded" && (
          <ol className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-2 sm:-mx-6 sm:px-6">
            {state.data.hourly.map((block) => (
              <HourItem
                key={block.time}
                block={block}
                timezoneOffset={state.data.timezoneOffset}
              />
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}

function HourItem({ block, timezoneOffset }: { block: HourlyBlock; timezoneOffset: number }) {
  return (
    <li className="flex w-20 shrink-0 snap-start flex-col items-center gap-1 rounded-xl bg-foreground/5 px-2 py-3 text-center">
      <span className="text-sm text-foreground/70">{cityTime(block.time, timezoneOffset)}</span>
      {block.icon && (
        <Image
          src={`https://openweathermap.org/img/wn/${block.icon}@2x.png`}
          alt={block.condition} // here the icon is the only description shown
          title={block.condition}
          width={48}
          height={48}
          unoptimized
          className="size-12"
        />
      )}
      <span className="text-base font-semibold">{degrees(block.tempC)}</span>
      {/* Only when rain or snow is possible at all, as the plan asks. */}
      {block.pop > 0 && (
        <span className="flex items-center gap-0.5 text-xs text-foreground/70">
          <DropIcon />
          <span className="sr-only">Вероятност за валежи</span>
          {percent(block.pop)}
        </span>
      )}
    </li>
  )
}

// A raindrop, drawn inline in the text colour (no icon package).
function DropIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3" fill="currentColor">
      <path d="M8 1.5c-.3 0-.5.2-.7.4C5.6 4.3 3.5 7.2 3.5 9.5a4.5 4.5 0 0 0 9 0c0-2.3-2.1-5.2-3.8-7.6-.2-.2-.4-.4-.7-.4Z" />
    </svg>
  )
}

function StripSkeleton() {
  return (
    <div className="-mx-5 flex gap-2 overflow-hidden px-5 sm:-mx-6 sm:px-6">
      <span className="sr-only">Зареждане…</span>
      {Array.from({ length: 8 }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="h-[124px] w-20 shrink-0 rounded-xl bg-foreground/10 motion-safe:animate-pulse"
        />
      ))}
    </div>
  )
}
