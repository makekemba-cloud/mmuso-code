/**
 * How the watch gets its time.
 * - realtime: the visitor's clock
 * - offset:   starts at `startTime` and runs forward from there
 * - fixed:    frozen at `startTime` (demo / still frame)
 */
export type WatchMode = 'realtime' | 'offset' | 'fixed'

export interface WatchProps {
  mode?: WatchMode
  /** 'HH:MM:SS' (or 'HH:MM') or a Date. Used by `offset` and `fixed` modes. */
  startTime?: string | Date
  /** Fade the watch up out of the darkness on mount. */
  intro?: boolean
}

export interface HandAngles {
  hour: number
  minute: number
  second: number
}

/** Unique SVG id per watch instance, so several watches can share a page. */
export interface WatchIds {
  lume: string
  soft: string
  handMetal: string
  pivotMetal: string
  ringMask: string
  secondFade: string
  minuteFade: string
  hourFade: string
}
