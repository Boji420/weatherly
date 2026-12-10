"use client";

// "Слънце и луна" (spec J8). Everything here is calculated, no extra API:
// - The sun: sunrise and sunset from /weather (the city's own times). The
//   arc is the day; the sun sits on it at the city's current time. At
//   night it is below the horizon, on a shallow dashed arc that runs from
//   sunset (right) back to the next sunrise (left). Day length =
//   sunset - sunrise. The clock ticks once a minute (lib/minute-clock).
// - The moon: its phase from today's date (lib/astro.ts, no API), drawn
//   as an SVG disc with the lit part shaped by that phase, plus its
//   Bulgarian name and how much of it is lit.

import { useId, useSyncExternalStore } from "react";
import type { CurrentWeather } from "@/types/weather";
import type { ApiState } from "@/lib/use-api";
import { cityClock, duration } from "@/lib/format";
import { moonPhase, sunPosition } from "@/lib/astro";
import {
  currentMinute,
  serverMinute,
  subscribeToMinutes,
} from "@/lib/minute-clock";
import { SectionError } from "@/components/section-error";
import { DashCard } from "./dash-card";

const skeleton = "rounded-md bg-dash-raised motion-safe:animate-pulse";

// The arc's geometry, in the SVG's own units (200 x 96).
const CX = 100;
const HORIZON = 74;
const RX = 86;
const DAY_RY = 58;
const NIGHT_RY = 12;

export function SunMoonCard({
  state,
  onRetry,
}: {
  state: ApiState<CurrentWeather>;
  onRetry: () => void;
}) {
  const minute = useSyncExternalStore(
    subscribeToMinutes,
    currentMinute,
    serverMinute,
  );
  return (
    <DashCard area="sun" title="Слънце и луна">
      {state.status === "error" && (
        <SectionError message={state.message} onRetry={onRetry} />
      )}
      {(state.status === "loading" || minute === null) &&
        state.status !== "error" && (
          // Same height as the loaded card: stacked on a narrow card,
          // side by side from @sm (the container query SunMoon uses).
          <div className="@container">
            <span className="sr-only">Зареждане…</span>
            <div aria-hidden="true" className="flex h-[200px] flex-col gap-6 @[22rem]:h-[100px] @[22rem]:flex-row">
              <span className={`flex-1 ${skeleton}`} />
              <span className={`size-20 shrink-0 self-center rounded-full ${skeleton}`} />
            </div>
          </div>
        )}
      {state.status === "loaded" && minute !== null && (
        <SunMoon data={state.data} nowS={minute * 60} />
      )}
    </DashCard>
  );
}

function SunMoon({ data, nowS }: { data: CurrentWeather; nowS: number }) {
  const { sunrise, sunset, timezoneOffset } = data;
  const sun =
    sunrise !== null && sunset !== null
      ? sunPosition(nowS, sunrise, sunset)
      : null;
  // Where the sun dot goes: on the day arc (left to right), or on the
  // night arc (right to left, below the horizon).
  const dot = sun
    ? sun.up
      ? {
          x: CX - RX * Math.cos(Math.PI * sun.progress),
          y: HORIZON - DAY_RY * Math.sin(Math.PI * sun.progress),
        }
      : {
          x: CX + RX * Math.cos(Math.PI * sun.progress),
          y: HORIZON + NIGHT_RY * Math.sin(Math.PI * sun.progress),
        }
    : null;
  const moon = moonPhase(new Date(nowS * 1000));
  const arcId = `sun-arc-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  // Compact (review fix 6): the arc with sunrise and sunset under it on
  // the left; the moon and the day length on the right. Side by side when
  // the CARD is at least 352px wide (a container query: it looks at the
  // card, not the screen), stacked when it is narrower.
  return (
    <div className="@container">
      <div className="flex flex-col gap-4 @[22rem]:flex-row @[22rem]:items-stretch @[22rem]:gap-5">
        <div className="min-w-0 flex-1">
          <svg
            viewBox={`0 0 200 ${HORIZON + NIGHT_RY + 6}`}
            aria-hidden="true"
            className="h-auto w-full max-w-[220px] @[22rem]:max-w-[160px]"
          >
            <defs>
              <linearGradient id={arcId} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" style={{ stopColor: "var(--sky-peach)" }} />
                <stop offset="100%" style={{ stopColor: "var(--sky-violet)" }} />
              </linearGradient>
            </defs>
            <line x1="4" y1={HORIZON} x2="196" y2={HORIZON} stroke="var(--dash-line)" strokeWidth="1.5" />
            <path
              d={`M${CX - RX} ${HORIZON} A ${RX} ${DAY_RY} 0 0 1 ${CX + RX} ${HORIZON}`}
              fill="none"
              stroke={`url(#${arcId})`}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d={`M${CX - RX} ${HORIZON} A ${RX} ${NIGHT_RY} 0 0 0 ${CX + RX} ${HORIZON}`}
              fill="none"
              stroke="var(--muted)"
              strokeWidth="1"
              strokeDasharray="3 4"
              opacity="0.5"
            />
            {dot && sun?.up && <circle cx={dot.x} cy={dot.y} r="13" fill="var(--sky-peach)" opacity="0.22" />}
            {dot && <circle cx={dot.x} cy={dot.y} r="6.5" fill={sun?.up ? "var(--sky-peach)" : "var(--muted)"} />}
          </svg>
          {/* Label and time on one line each: keeps the card short. */}
          <dl className="mt-1.5 flex max-w-[220px] justify-between gap-3 @[22rem]:max-w-[160px]">
            <div className="flex items-baseline gap-1.5">
              <dt className="text-[12px] leading-4 text-muted">Изгрев</dt>
              <dd className="text-[15px] leading-5 font-semibold tabular-nums">
                {sunrise === null ? "—" : cityClock(sunrise, timezoneOffset)}
              </dd>
            </div>
            <div className="flex items-baseline gap-1.5">
              <dt className="text-[12px] leading-4 text-muted">Залез</dt>
              <dd className="text-[15px] leading-5 font-semibold tabular-nums">
                {sunset === null ? "—" : cityClock(sunset, timezoneOffset)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col justify-center gap-3 border-dash-line max-@[22rem]:border-t max-@[22rem]:pt-4 @[22rem]:border-l @[22rem]:pl-5">
          <div className="flex items-center gap-3">
            <MoonDisc cycle={moon.cycle} />
            <div>
              <p className="text-[14px] leading-5 font-semibold">{moon.name}</p>
              <p className="text-[12px] leading-4 text-muted tabular-nums">
                Осветена {Math.round(moon.illumination * 100)}%
              </p>
            </div>
          </div>
          {sun && (
            <dl className="border-t border-dash-line pt-2">
              <dt className="text-[12px] leading-4 text-muted">Продължителност на деня</dt>
              <dd className="text-[14px] leading-5 font-medium whitespace-nowrap tabular-nums">{duration(sun.dayLengthS)}</dd>
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}

// The moon as seen from the northern hemisphere: lit on the right while
// it grows (cycle 0 -> 0.5), on the left while it shrinks. The lit shape
// is one edge of the disc (a half circle) closed by the "terminator", an
// ellipse whose width follows the phase: a thin bulge for a crescent, a
// wide one past the half for a gibbous moon.
function MoonDisc({ cycle }: { cycle: number }) {
  const r = 26;
  const c = 32;
  const waxing = cycle < 0.5;
  const rx = Math.abs(Math.cos(cycle * 2 * Math.PI)) * r;
  const gibbous = cycle > 0.25 && cycle < 0.75;
  // Edge: top -> bottom down the lit side. Terminator: bottom -> top,
  // bulging into the dark side (crescent) or the lit side (gibbous).
  const edgeSweep = waxing ? 1 : 0;
  const terminatorSweep = waxing === gibbous ? 1 : 0;
  const lit = `M${c} ${c - r} A ${r} ${r} 0 0 ${edgeSweep} ${c} ${c + r} A ${rx} ${r} 0 0 ${terminatorSweep} ${c} ${c - r} Z`;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="size-14 shrink-0 overflow-visible">
      {/* The dark part of the moon is a deep navy disc in both themes, so
          the lit shape (even a 2% sliver) is bright against it (review
          fix 8); a faint glow follows the lit shape. */}
      {/* 3 units wider than the lit shape: on a white card the sliver
          and its glow still have dark sky on both sides. */}
      <circle cx={c} cy={c} r={r + 3} fill="var(--moon-dark)" />
      <path d={lit} fill="var(--moon-lit)" className="moon-lit" />
    </svg>
  );
}
