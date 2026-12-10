// Small helpers shared by the two cobe globes: the landing's (H1) and the
// dashboard sidebar's (J3).

export type Rgb = [number, number, number]
export type GlobePalette = { dots: Rgb; glow: Rgb; warm: Rgb; cool: Rgb }

// cobe's rotation for "this longitude faces the viewer" (checked in the
// browser on the landing globe: Sofia's anchor sits at 50% across, on the
// front, when facing Sofia's longitude).
export function phiFacing(longitude: number): number {
  return -Math.PI / 2 - (longitude * Math.PI) / 180
}

// The globe's colours for the current theme, from CSS variables
// (globals.css, "The globe"), read on `element` so a section can override
// them.
export function readGlobePalette(element: HTMLElement): GlobePalette {
  const style = getComputedStyle(element)
  const read = (name: string) => hexToRgb(style.getPropertyValue(name))
  return { dots: read("--globe-dots"), glow: read("--globe-glow"), warm: read("--globe-warm"), cool: read("--globe-cool") }
}

// "#60a5fa" -> [0.376, 0.647, 0.98]: cobe wants colours as 0-1 numbers.
export function hexToRgb(value: string): Rgb {
  const hex = value.trim().replace("#", "")
  const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex
  const number = Number.parseInt(full, 16)
  if (Number.isNaN(number)) return [1, 1, 1]
  return [((number >> 16) & 255) / 255, ((number >> 8) & 255) / 255, (number & 255) / 255]
}
