<script setup lang="ts">
import { computed } from 'vue'
import type { WatchIds } from './watch.types'
import { polar, angleGap } from './watch.utils'

const props = defineProps<{
  ids: WatchIds
  /** Hour hand angle. Updated about once a minute, not every frame. */
  hourAngle: number
}>()

/*
  Hour numerals only (minutes are the ticks on the light ring).
  They are invisible in the dark; the hour hand lights the numeral it points
  at. Between two hours the light hands over smoothly from one to the next.
*/
const NUMERAL_RADIUS = 128
const positions = Array.from({ length: 12 }, (_, i) => {
  const n = i + 1
  return { n, angle: n * 30, ...polar(n * 30, NUMERAL_RADIUS) }
})

const numerals = computed(() =>
  positions.map((p) => {
    const gap = angleGap(p.angle, props.hourAngle)
    // Full at 0°, gone by 24° (≈ 48 minutes away)
    const light = Math.max(0, 1 - gap / 24)
    return { ...p, light }
  }),
)
</script>

<template>
  <g :filter="`url(#${ids.soft})`">
    <text
      v-for="num in numerals" :key="num.n"
      v-show="num.light > 0"
      :x="num.x" :y="num.y"
      class="watch-numeral"
      text-anchor="middle" dominant-baseline="central"
      fill="#f4f6fa"
      :fill-opacity="num.light"
    >{{ num.n }}</text>
  </g>
</template>

<style scoped>
.watch-numeral {
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-size: 26px;
  font-weight: 300;
}
</style>
