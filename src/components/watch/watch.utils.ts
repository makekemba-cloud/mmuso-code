import type { HandAngles, WatchIds } from './watch.types'

// ── Geometry (SVG user units; the watch is drawn in a 400×400 viewBox) ──
export const VIEWBOX = 400
export const C = VIEWBOX / 2 // pivot
export const R = 180 // dial radius

/** Time shown in the reference recording (hour hand on 2, minute hand near 10). */
export const REFERENCE_TIME = '01:48:56'

/** Point on the dial. Clock angle: 0° = 12 o'clock, clockwise. */
export const polar = (angleDeg: number, radius: number) => {
  const a = ((angleDeg - 90) * Math.PI) / 180
  return { x: C + radius * Math.cos(a), y: C + radius * Math.sin(a) }
}

/** SVG arc path along a circle, clockwise from one clock angle to another. */
export const arc = (from: number, to: number, radius: number) => {
  const a = polar(from, radius)
  const b = polar(to, radius)
  const sweep = (to - from + 360) % 360
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${radius} ${radius} 0 ${sweep > 180 ? 1 : 0} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`
}

/** Smallest angle between two clock angles (0–180). */
export const angleGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

/** Continuous hand angles; the second hand includes milliseconds for a smooth sweep. */
export const handAngles = (d: Date): HandAngles => {
  const s = d.getSeconds() + d.getMilliseconds() / 1000
  const m = d.getMinutes() + s / 60
  const h = (d.getHours() % 12) + m / 60
  return { hour: h * 30, minute: m * 6, second: s * 6 }
}

/** 'HH:MM[:SS]' → today at that time. Dates pass through. */
export const parseTime = (t: string | Date): Date => {
  if (t instanceof Date) return new Date(t.getTime())
  const [h = 0, m = 0, s = 0] = t.split(':').map((n) => Number(n) || 0)
  const d = new Date()
  d.setHours(h, m, s, 0)
  return d
}

export const makeIds = (prefix: string): WatchIds => ({
  lume: `${prefix}-lume`,
  soft: `${prefix}-soft`,
  handMetal: `${prefix}-hand-metal`,
  pivotMetal: `${prefix}-pivot-metal`,
  ringMask: `${prefix}-ring-mask`,
  secondFade: `${prefix}-second-fade`,
  minuteFade: `${prefix}-minute-fade`,
  hourFade: `${prefix}-hour-fade`,
})

// ── Light windows: how much of the ring each hand lights ──
/** Second hand: 2 seconds either side (1 s = 6°). */
export const SECOND_WINDOW_DEG = 2 * 6
/** Minute hand: 3 minutes either side (1 min = 6°). */
export const MINUTE_WINDOW_DEG = 3 * 6
/** Hour hand: same width as the minute window, but only a faint glimmer. */
export const HOUR_WINDOW_DEG = 3 * 6
/** Brightness of the hour hand's light on the ring (0–1). */
export const HOUR_LIGHT = 0.05
