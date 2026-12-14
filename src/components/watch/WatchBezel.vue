<script setup lang="ts">
import { ref } from 'vue'
import type { WatchIds } from './watch.types'
import { VIEWBOX, C, R, polar, SECOND_WINDOW_DEG, MINUTE_WINDOW_DEG } from './watch.utils'

defineProps<{ ids: WatchIds }>()

/*
  The light ring: rim + minute ticks, drawn in full, but hidden behind a mask.
  The mask holds two "light windows" — soft wedges centred on the second hand
  (±2 s) and the minute hand (±3 min). The parent rotates the wedges with the
  hands every frame, so the light travels all the way round the dial and
  everything outside the windows stays pure black.
*/

// Minute ticks ("mini sticks"); the hour positions are a touch longer
const ticks = Array.from({ length: 60 }, (_, i) => {
  const angle = i * 6
  const isHour = i % 5 === 0
  return { a: polar(angle, R - 4), b: polar(angle, R - (isHour ? 15 : 10)), isHour }
})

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

const secondWindow = ref<SVGGElement | null>(null)
const minuteWindow = ref<SVGGElement | null>(null)

defineExpose({ secondWindow, minuteWindow })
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

      <mask :id="ids.ringMask" maskUnits="userSpaceOnUse" x="0" y="0" :width="VIEWBOX" :height="VIEWBOX">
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
        stroke="#eef1f5" :stroke-width="t.isHour ? 1.8 : 1.1" stroke-linecap="round"
      />
    </g>
  </g>
</template>
