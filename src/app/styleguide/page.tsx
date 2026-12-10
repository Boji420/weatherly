// /styleguide: the Weatherly design system on one page (build spec, Part E
// stage 1). A tool for us, not a page for visitors: nothing links to it
// and search engines are told not to index it.
//
// Its labels are in English on purpose: it is developer documentation,
// like the README. Every Bulgarian sample sentence is taken from
// 01-plan/BULGARIAN-COPY.md, never made up.
//
// What it shows:
// - Type scale: follows the page theme (use the toggle top right).
// - Colours, radii, shadows, gradient: rendered TWICE side by side, in a
//   box forced to light and a box forced to dark (class="light" /
//   class="dark", see globals.css section 1), so both themes are visible
//   at once without toggling.
// - Motion: every motion token, playable.

import type { Metadata } from "next"
import type { ReactNode } from "react"
import { notFound } from "next/navigation"
import { ThemeToggle } from "@/components/theme-toggle"
import { loops, revealDistancePx, revealStaggerMs } from "@/lib/motion"
import { MotionDemo } from "./motion-demo"
import { TokenValue } from "./token-value"

export const metadata: Metadata = {
  title: "Styleguide · Weatherly",
  robots: { index: false, follow: false },
}

// Each type role: its class, the spec values (desktop / mobile), and a
// sample from the copy file. Classes are written out in full so Tailwind
// finds them when it scans this file.
const TYPE_SCALE = [
  { token: "type-display", spec: "72/1.125 · mobile 40 · 600 · -0.04em", className: "type-display", sample: "Цялата прогноза. Нищо излишно." },
  { token: "type-h1", spec: "64/1.2 · mobile 36/1.15 · 600 · -0.04em", className: "type-h1", sample: "Времето, ясно и красиво, за всеки град." },
  { token: "type-h2", spec: "44/1.125 · mobile 32 · 600 · -0.04em", className: "type-h2", sample: "Където и да сте." },
  { token: "type-h3", spec: "24/1.33 · mobile 20 · 600 · -0.04em", className: "type-h3", sample: "Прогноза за 5 дни" },
  { token: "type-lead", spec: "20/1.375 · mobile 17/1.4 · 500 · -0.02em", className: "type-lead text-muted", sample: "Текущото време, следващите 24 часа и 5 дни напред — плюс любимите Ви градове, запазени в акаунта Ви." },
  { token: "type-body-lg", spec: "18/1.375 · mobile 16/1.4 · 500 · -0.02em", className: "type-body-lg text-muted", sample: "Любимите Ви градове са защитени на ниво база данни — всеки потребител вижда само своите." },
  { token: "type-body", spec: "16/1.5 · 400 · 0", className: "type-body", sample: "Запазвайте любимите си градове и ги намирайте при всяко влизане." },
  { token: "type-small", spec: "14/1.5 · 500 · 0", className: "type-small text-muted", sample: "Безплатно, без банкова карта" },
  { token: "type-eyebrow", spec: "13 · 600 · +0.06em · uppercase", className: "type-eyebrow text-muted", sample: "Следващите 24 часа" },
] as const

const COLOURS = [
  { token: "--background", className: "bg-background" },
  { token: "--surface", className: "bg-surface" },
  { token: "--surface-strong", className: "bg-surface-strong" },
  { token: "--border", className: "bg-border" },
  { token: "--border-strong", className: "bg-border-strong" },
  { token: "--input-border", className: "bg-input-border" },
  { token: "--foreground", className: "bg-foreground" },
  { token: "--muted", className: "bg-muted" },
  { token: "--muted-2", className: "bg-muted-2" },
  { token: "--accent", className: "bg-accent" },
  { token: "--night", className: "bg-night" },
] as const

const RADII = [
  { token: "rounded-sm", px: "8px", use: "buttons", className: "rounded-sm" },
  { token: "rounded-md", px: "10px", use: "chips, windows", className: "rounded-md" },
  { token: "rounded-lg", px: "16px", use: "content cards", className: "rounded-lg" },
  { token: "rounded-xl", px: "20px", use: "glass cards", className: "rounded-xl" },
  { token: "rounded-pill", px: "9999px", use: "badges, pills", className: "rounded-pill" },
] as const

const SHADOWS = [
  { token: "shadow-float", use: "floating product cards", className: "shadow-float" },
  { token: "shadow-window", use: "product windows", className: "shadow-window" },
  { token: "shadow-chip", use: "chips, icon tiles", className: "shadow-chip" },
] as const

export default function StyleguidePage() {
  // Not on the live site: in any `next build` (Vercel included) NODE_ENV is
  // "production", so the page answers 404. Only `next dev` shows it, same
  // as /styleguide/dashboard.
  if (process.env.NODE_ENV === "production") notFound()

  return (
    <main className="flex-1">
      <header className="border-b border-border">
        <div className="page-container flex items-center justify-between gap-4 py-4">
          <div>
            <p className="type-h3">Weatherly design system</p>
            <p className="type-small text-muted">
              Hidden page · source: globals.css + src/lib/motion.ts
            </p>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <div className="page-container flex flex-col gap-24 py-16">
        {/* ---------------------------------------------------------- Fonts */}
        <Section title="Fonts" note="Inter (variable) for everything, JetBrains Mono for live numbers. Both loaded with the Cyrillic subset.">
          <div className="flex flex-col gap-3">
            {(["font-extralight", "font-light", "font-normal", "font-medium", "font-semibold", "font-bold"] as const).map(
              (weight, index) => (
                <div key={weight} className="grid gap-1 sm:grid-cols-[120px_1fr] sm:items-baseline sm:gap-4">
                  <span className="font-mono text-[13px] text-muted">Inter {200 + index * 100}</span>
                  <span className={`text-[28px] leading-tight tracking-[-0.02em] ${weight}`}>
                    Прогноза за времето в София · Ж Щ Ъ Ю Я
                  </span>
                </div>
              ),
            )}
            <div className="grid gap-1 pt-4 sm:grid-cols-[120px_1fr] sm:items-baseline sm:gap-4">
              <span className="font-mono text-[13px] text-muted">Mono 400</span>
              <span className="font-mono text-[14px] text-muted">
                Сега в София · <span className="text-foreground">3,4°</span> ·{" "}
                <span className="text-foreground">14:32:07</span>
              </span>
            </div>
          </div>
        </Section>

        {/* ----------------------------------------------------- Type scale */}
        <Section title="Type scale" note="Desktop values above 640px wide, mobile values below. Resize the window to see each step switch.">
          <div className="flex flex-col">
            {TYPE_SCALE.map((row) => (
              <div key={row.token} className="flex flex-col gap-2 border-t border-border py-6">
                <span className="font-mono text-[13px] text-muted">
                  {row.token} <span className="text-muted-2">· {row.spec}</span>
                </span>
                <p className={row.className}>{row.sample}</p>
              </div>
            ))}

            <div className="flex flex-col gap-2 border-t border-border py-6">
              <span className="font-mono text-[13px] text-muted">
                type-statement, two-tone <span className="text-muted-2">· 36/1.25 · mobile 22 · 500 · -0.04em · 2nd part: text-tone-2 (muted on phones, muted-2 above 640px)</span>
              </span>
              <p className="type-statement max-w-[900px]">
                Една прогноза, която се чете с един поглед.{" "}
                <span className="text-tone-2">Температура, валежи и вятър — събрани на едно място.</span>
              </p>
            </div>

            <div className="flex flex-col gap-2 border-t border-border py-6">
              <span className="font-mono text-[13px] text-muted">
                type-temp-hero <span className="text-muted-2">· 112/1 · mobile 88 · 200 · -0.04em · sample number</span>
              </span>
              <p className="type-temp-hero">3°</p>
            </div>
          </div>
        </Section>

        {/* ------------------------------------- Colours etc., both themes */}
        <Section title="Colours, radii, shadows" note="The same tokens rendered twice: left forced to light, right forced to dark. The values are read live from the CSS.">
          <div className="grid gap-6 lg:grid-cols-2">
            <ThemePanel theme="light" />
            <ThemePanel theme="dark" />
          </div>
        </Section>

        {/* --------------------------------------------------------- Motion */}
        <Section
          title="Motion"
          note={`Values from src/lib/motion.ts. Stagger ${revealStaggerMs}ms, reveal distance ${revealDistancePx}px, marquee ${loops.marqueeMs / 1000}s, sky drift ${loops.skyMinMs / 1000}–${loops.skyMaxMs / 1000}s. With reduced motion on in the OS, the dots jump instead of glide.`}
        >
          <MotionDemo />
        </Section>

        {/* ----------------------------------------------------- Containers */}
        <Section title="Layout" note="page-container: max 1280px, 24px side padding (16px on phones). section-y: 200px above and below each landing section (96px on phones).">
          <div className="rounded-md border border-dashed border-border-strong p-4">
            <div className="h-10 rounded-sm bg-surface-strong" />
            <p className="pt-2 font-mono text-[13px] text-muted">
              This page sits in page-container: the dashed box spans its full content width.
            </p>
          </div>
        </Section>
      </div>
    </main>
  )
}

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="type-eyebrow text-accent">{title}</h2>
        <p className="type-small max-w-[720px] text-muted">{note}</p>
      </div>
      {children}
    </section>
  )
}

// One theme's worth of tokens. The class "light" or "dark" on the outer
// box switches every token inside it, whatever the page's theme is.
function ThemePanel({ theme }: { theme: "light" | "dark" }) {
  return (
    <div className={`${theme} flex flex-col gap-8 rounded-lg border border-border bg-background p-6 text-foreground`}>
      <p className="type-eyebrow text-muted">{theme === "light" ? "Light" : "Dark"}</p>

      {/* Colour swatches */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {COLOURS.map((colour) => (
          <div key={colour.token} className="flex flex-col gap-1.5">
            <div className={`h-14 rounded-md border border-border ${colour.className}`} />
            <span className="font-mono text-[12px]">{colour.token}</span>
            <TokenValue name={colour.token} />
          </div>
        ))}
      </div>

      {/* Text in each text colour */}
      <div className="flex flex-col gap-1 rounded-md bg-surface p-4">
        <p className="type-body-lg">
          Една прогноза, която се чете с един поглед.{" "}
          <span className="text-tone-2">Температура, валежи и вятър — събрани на едно място.</span>
        </p>
        <p className="type-small text-muted">Безплатно, без банкова карта</p>
        <p className="type-small text-accent">Отворете таблото →</p>
      </div>

      {/* Sky gradient: as a fill, and inside letters */}
      <div className="flex flex-col gap-3">
        <span className="font-mono text-[12px]">--sky-gradient</span>
        <div className="h-10 rounded-md bg-sky-gradient" />
        <p className="type-h2">
          Времето, <span className="text-sky-gradient font-medium">ясно</span> и{" "}
          <span className="text-sky-gradient font-medium">красиво</span>
        </p>
      </div>

      {/* Radii */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {RADII.map((radius) => (
          <div key={radius.token} className="flex flex-col gap-1.5">
            <div className={`h-14 border border-border-strong bg-surface ${radius.className}`} />
            <span className="font-mono text-[12px]">{radius.token}</span>
            <span className="font-mono text-[12px] text-muted">
              {radius.px} · {radius.use}
            </span>
          </div>
        ))}
      </div>

      {/* Shadows: shown on a surface so the edges are visible */}
      <div className="grid gap-6 rounded-md bg-surface p-6 sm:grid-cols-3">
        {SHADOWS.map((shadow) => (
          <div key={shadow.token} className="flex flex-col gap-2">
            <div className={`h-16 rounded-md bg-background ${shadow.className}`} />
            <span className="font-mono text-[12px]">{shadow.token}</span>
            <span className="font-mono text-[12px] text-muted">{shadow.use}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
