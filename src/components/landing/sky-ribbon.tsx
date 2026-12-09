// The sky ribbon behind the hero (build spec B2): a soft, flowing band of
// the four sky colours, from about a quarter of the width to the right
// edge, reaching up behind the header.
//
// How it is built, no JavaScript at all:
// - Four long, flat ovals, one per sky colour, overlapping in a diagonal
//   band that rises to the top right.
// - Each oval is a radial gradient that fades to transparent at its edge,
//   so they melt into one another and read as one soft ribbon.
// - Each oval slowly travels round a small circle (the `sky-orbit`
//   animation in globals.css), each at its own speed between 20s and 40s,
//   so the ribbon gently shifts and never visibly repeats.
// - The bottom of the whole band fades out (sky-ribbon-mask), so it never
//   ends in a hard line.
// - Dark mode: 70% opacity over the warm black, so it reads as an aurora.
// - Reduced motion: the global rule in globals.css stops the animation;
//   the ovals stay where they are.
//
// It is decoration only: aria-hidden, and it can't be clicked.

import type { CSSProperties } from "react"

// Classes are written out in full so Tailwind finds them.
const BLOBS = [
  {
    className: "[--blob-color:var(--sky-peach)] left-[12%] top-[130px] h-[220px] w-[56%] sm:h-[300px]",
    tilt: "-14deg",
    orbit: "28px",
    duration: "var(--motion-sky-min-duration)",
    delay: "0s",
  },
  {
    className: "[--blob-color:var(--sky-pink)] left-[30%] top-[40px] h-[220px] w-[56%] sm:h-[300px]",
    tilt: "-17deg",
    orbit: "36px",
    duration: "calc(var(--motion-sky-min-duration) * 1.25)",
    delay: "-6s",
  },
  {
    className: "[--blob-color:var(--sky-violet)] left-[48%] top-[-50px] h-[230px] w-[56%] sm:h-[310px]",
    tilt: "-20deg",
    orbit: "32px",
    duration: "calc(var(--motion-sky-min-duration) * 1.5)",
    delay: "-13s",
  },
  {
    className: "[--blob-color:var(--sky-blue)] left-[64%] top-[-150px] h-[250px] w-[58%] sm:h-[330px]",
    tilt: "-24deg",
    orbit: "40px",
    duration: "var(--motion-sky-max-duration)",
    delay: "-21s",
  },
] as const

export function SkyRibbon() {
  return (
    <div
      aria-hidden="true"
      className="sky-ribbon-mask pointer-events-none absolute inset-x-0 -top-[52px] -z-10 h-[760px] overflow-hidden dark:opacity-70"
    >
      {BLOBS.map((blob) => (
        <div
          key={blob.className}
          className={`sky-blob ${blob.className}`}
          style={
            {
              "--tilt": blob.tilt,
              "--orbit": blob.orbit,
              animationDuration: blob.duration,
              animationDelay: blob.delay,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
