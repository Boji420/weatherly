// One day's temperature bar in the 5-day card ("Прогноза за 5 дни").
//
// How a range bar works, in plain words:
// - Every row has the same grey track. The track's left end is the
//   COLDEST temperature of all the days shown, its right end the WARMEST.
// - Each day's coloured part starts at that day's low and ends at its
//   high, so you can compare days at a glance: a cold day's bar sits to
//   the left, a warm day's to the right, a day with a big swing is long.
// - The colour runs cold blue -> warm peach across the WHOLE track; each
//   bar shows only its own slice of it, so a warm bar is warm-coloured.
// - Today's row has a small dot at the current temperature.
//
// start and width are fractions of the track (0..1); dot is where today's
// current temperature sits, or null for no dot.

export function RangeBar({ start, width, dot }: { start: number; width: number; dot: number | null }) {
  return (
    <span className="relative h-1.5 flex-1 rounded-pill bg-foreground/10">
      <span
        className="absolute inset-y-0 rounded-pill"
        style={{
          left: `${start * 100}%`,
          width: `${width * 100}%`,
          // The full cold->warm gradient, stretched to the whole track and
          // shifted so this bar shows its own slice.
          backgroundImage: "var(--temp-gradient)",
          backgroundSize: `${100 / width}% 100%`,
          backgroundPosition: width < 1 ? `${(start / (1 - width)) * 100}% 0` : "0 0",
        }}
      />
      {dot !== null && (
        <span
          className="absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-pill bg-background ring-1 ring-foreground/30"
          style={{ left: `${dot * 100}%` }}
        />
      )}
    </span>
  )
}
