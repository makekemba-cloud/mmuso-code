<script setup lang="ts">
import { ref } from 'vue'
import type { WatchIds } from './watch.types'
import { VIEWBOX, C, R, polar, SECOND_WINDOW_DEG, MINUTE_WINDOW_DEG, HOUR_WINDOW_DEG, HOUR_LIGHT } from './watch.utils'

defineProps<{ ids: WatchIds }>()

/*
  The light ring: rim, hour / minute / second ticks and minute numbers, drawn in full, but hidden behind a mask.
  The mask holds two "light windows" — soft wedges centred on the second hand
  (±2 s), the minute hand (±3 min) and, very faintly, the hour hand. The parent rotates the wedges with the
  hands every frame, so the light travels all the way round the dial and
  everything outside the windows stays pure black.
*/

// Ticks in three sizes, 240 steps of 1.5°:
//   hour   — large (every 20th step = every 5 minutes)
//   minute — mid-size (every 4th step)
//   second — very small (the 3 steps between minutes)
type TickKind = 'hour' | 'minute' | 'second'
const LENGTH = { hour: 15, minute: 9, second: 4.5 } as const
const WIDTH = { hour: 1.9, minute: 1.1, second: 0.6 } as const
const ticks = Array.from({ length: 240 }, (_, i) => {
  const angle = i * 1.5
  const kind: TickKind = i % 20 === 0 ? 'hour' : i % 4 === 0 ? 'minute' : 'second'
  return { a: polar(angle, R - 4), b: polar(angle, R - 4 - LENGTH[kind]), kind }
})

// Minute numbers just inside the hour ticks
const minuteNumbers = [0, 10, 20, 30, 40, 50].map((m) => ({
  text: String(m).padStart(2, '0'),
  ...polar(m * 6, R - 30),
}))

// Wedge drawn pointing at 12, spanning ±span degrees, reaching past the rim
const WEDGE_R = R + 14
const wedge = (span: number) => {
  const a = polar(-span, WEDGE_R)
  const b = polar(span, WEDGE_R)
  return `M ${C} ${C} L ${a.x} ${a.y} A ${WEDGE_R} ${WEDGE_R} 0 0 1 ${b.x} ${b.y} Z`
}
// Horizontal fade across the wedge: transparent at both edges, brightest on the hand
// (fading to transparent, not black, so overlapping windows add up instead of cutting each other)
// Measured at the inner end of the ticks, so the light is fully gone before
// it reaches the wedge's straight edge (no hard cut on the ring)
const fadeX = (span: number) => ({ x1: polar(-span, R - 16).x, x2: polar(span, R - 16).x })

const second = { path: wedge(SECOND_WINDOW_DEG), ...fadeX(SECOND_WINDOW_DEG) }
const minute = { path: wedge(MINUTE_WINDOW_DEG), ...fadeX(MINUTE_WINDOW_DEG) }
const hour = { path: wedge(HOUR_WINDOW_DEG), ...fadeX(HOUR_WINDOW_DEG) }

const secondWindow = ref<SVGGElement | null>(null)
const minuteWindow = ref<SVGGElement | null>(null)
const hourWindow = ref<SVGGElement | null>(null)

defineExpose({ secondWindow, minuteWindow, hourWindow })
</script>

<template>
  <g>
    <defs>
      <linearGradient :id="ids.secondFade" gradientUnits="userSpaceOnUse" :x1="second.x1" y1="0" :x2="second.x2" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0" />
        <stop offset="0.5" stop-color="#fff" stop-opacity="1" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </linearGradient>
      <linearGradient :id="ids.minuteFade" gradientUnits="userSpaceOnUse" :x1="minute.x1" y1="0" :x2="minute.x2" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0" />
        <stop offset="0.5" stop-color="#fff" stop-opacity="0.85" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </linearGradient>

      <linearGradient :id="ids.hourFade" gradientUnits="userSpaceOnUse" :x1="hour.x1" y1="0" :x2="hour.x2" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0" />
        <stop offset="0.5" stop-color="#fff" :stop-opacity="HOUR_LIGHT" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </linearGradient>

      <mask :id="ids.ringMask" maskUnits="userSpaceOnUse" x="0" y="0" :width="VIEWBOX" :height="VIEWBOX">
        <!-- Hour hand: almost invisible glimmer -->
        <g ref="hourWindow">
          <path :d="hour.path" :fill="`url(#${ids.hourFade})`" />
        </g>
        <g ref="minuteWindow">
          <path :d="minute.path" :fill="`url(#${ids.minuteFade})`" />
        </g>
        <g ref="secondWindow">
          <path :d="second.path" :fill="`url(#${ids.secondFade})`" />
        </g>
      </mask>
    </defs>

    <!-- Everything here is invisible except inside the light windows -->
    <g :mask="`url(#${ids.ringMask})`" :filter="`url(#${ids.soft})`">
      <circle :cx="C" :cy="C" :r="R" fill="none" stroke="#eef1f5" stroke-width="1.6" />
      <line
        v-for="(t, i) in ticks" :key="i"
        :x1="t.a.x" :y1="t.a.y" :x2="t.b.x" :y2="t.b.y"
        stroke="#eef1f5" :stroke-width="WIDTH[t.kind]" stroke-linecap="round"
      />
      <text
        v-for="n in minuteNumbers" :key="n.text"
        :x="n.x" :y="n.y" class="minute-number"
        text-anchor="middle" dominant-baseline="central"
        fill="#eef1f5"
      >{{ n.text }}</text>
    </g>
  </g>
</template>

<style scoped>
.minute-number {
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.04em;
}
</style>
