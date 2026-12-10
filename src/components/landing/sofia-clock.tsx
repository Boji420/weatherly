"use client"

// The ticking Sofia clock in the hero's live line: "14:32:07".
//
// Why it only appears once the page is running in the browser (build spec
// Part F, item 5): the server builds the HTML at one moment and the
// browser shows it a moment later. If both printed the time, the two
// would differ and React would report a hydration error. So the server
// sends a blank of exactly the clock's width (8 characters in a
// monospaced font), and the browser fills in the time. Nothing shifts.
//
// The digits roll like a mechanical counter (NumberFlow). With reduced
// motion on, NumberFlow swaps them without rolling.

import { useSyncExternalStore } from "react"
import NumberFlow, { NumberFlowGroup } from "@number-flow/react"
import { numberFlowTiming } from "@/lib/motion"

// Sofia's wall clock, whatever timezone the visitor's computer is in.
const sofiaTime = new Intl.DateTimeFormat("bg-BG", {
  timeZone: "Europe/Sofia",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
})

// A tiny "time store" React can subscribe to. It ticks exactly on each
// new second (not just every 1000ms from whenever it started), so the
// seconds never skip or repeat.
function subscribe(onTick: () => void) {
  let timer: ReturnType<typeof setTimeout>
  const tick = () => {
    onTick()
    timer = setTimeout(tick, 1000 - (Date.now() % 1000))
  }
  timer = setTimeout(tick, 1000 - (Date.now() % 1000))
  return () => clearTimeout(timer)
}
const currentSecond = () => Math.floor(Date.now() / 1000)
// On the server, and during the browser's first pass: no time yet.
const noTimeOnServer = () => null

const twoDigits = { minimumIntegerDigits: 2 } as const

export function SofiaClock() {
  const second = useSyncExternalStore(subscribe, currentSecond, noTimeOnServer)

  if (second === null) {
    return <span className="inline-block w-[8ch]" />
  }

  const parts = sofiaTime.formatToParts(new Date(second * 1000))
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0)

  return (
    // The clock is decoration for screen readers: announcing a number
    // that changes every second would only be noise.
    <span aria-hidden="true" className="inline-flex w-[8ch]">
      <NumberFlowGroup>
        <NumberFlow {...numberFlowTiming} value={part("hour")} format={twoDigits} trend={1} digits={{ 1: { max: 2 } }} />
        :
        {/* digits: the tens of minutes and seconds only go up to 5, so
            59 -> 00 rolls forward like a real clock. */}
        <NumberFlow {...numberFlowTiming} value={part("minute")} format={twoDigits} trend={1} digits={{ 1: { max: 5 } }} />
        :
        <NumberFlow {...numberFlowTiming} value={part("second")} format={twoDigits} trend={1} digits={{ 1: { max: 5 } }} />
      </NumberFlowGroup>
    </span>
  )
}
