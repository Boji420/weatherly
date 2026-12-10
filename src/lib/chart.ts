// Drawing a smooth line through data points, for the landing page's
// 24-hour temperature curve (build spec B4).
//
// Why not just join the points with straight lines? It looks like a
// broken stick. Why not any smooth curve? A naive curve can overshoot:
// between 2° and 2° it may bulge up to 2,6°, showing a temperature that
// was never forecast. This uses "monotone cubic" smoothing (the
// Fritsch–Carlson method, the same idea charting libraries call
// "monotone"): the curve is smooth, but between two points it never goes
// higher or lower than those two points.

export type Point = { x: number; y: number }

// An SVG path ("M x y C ...") through every point, left to right.
export function monotonePath(points: Point[]): string {
  const n = points.length
  if (n === 0) return ""
  const first = points[0]!
  if (n === 1) return `M${first.x},${first.y}`

  // The slope of the straight line between each pair of neighbours.
  const secants: number[] = []
  for (let i = 0; i < n - 1; i++) {
    const a = points[i]!
    const b = points[i + 1]!
    secants.push((b.y - a.y) / (b.x - a.x))
  }

  // The direction the curve leaves each point in: the average of the two
  // neighbouring slopes, or flat at a peak or a valley (so the peak is
  // exactly at the data point, not beside it).
  const tangents: number[] = points.map((_, i) => {
    if (i === 0) return secants[0]!
    if (i === n - 1) return secants[n - 2]!
    const before = secants[i - 1]!
    const after = secants[i]!
    return before * after <= 0 ? 0 : (before + after) / 2
  })

  // Fritsch–Carlson: tame tangents that are too steep for their segment,
  // which is what would otherwise cause the overshoot.
  for (let i = 0; i < n - 1; i++) {
    const secant = secants[i]!
    if (secant === 0) {
      tangents[i] = 0
      tangents[i + 1] = 0
      continue
    }
    const a = tangents[i]! / secant
    const b = tangents[i + 1]! / secant
    const s = a * a + b * b
    if (s > 9) {
      const tau = 3 / Math.sqrt(s)
      tangents[i] = tau * a * secant
      tangents[i + 1] = tau * b * secant
    }
  }

  // Each segment becomes one cubic Bézier curve. Its two control points
  // sit a third of the way along, in the direction of the tangents.
  let path = `M${round(first.x)},${round(first.y)}`
  for (let i = 0; i < n - 1; i++) {
    const a = points[i]!
    const b = points[i + 1]!
    const third = (b.x - a.x) / 3
    path +=
      ` C${round(a.x + third)},${round(a.y + tangents[i]! * third)}` +
      ` ${round(b.x - third)},${round(b.y - tangents[i + 1]! * third)}` +
      ` ${round(b.x)},${round(b.y)}`
  }
  return path
}

function round(value: number): number {
  return Math.round(value * 10) / 10
}
