<script setup lang="ts">
import { ref } from 'vue'
import type { WatchIds } from './watch.types'
import { C } from './watch.utils'

defineProps<{ ids: WatchIds }>()

/*
  Hands are drawn pointing at 12; the parent rotates each group around the
  pivot (C, C) with GSAP, so nothing here re-renders while the watch runs.

  Proportions (fractions of the 180 dial radius) taken from the reference:
    hour   ≈ 0.55 R, lume 0.30–0.52 R
    minute ≈ 0.76 R, lume 0.45–0.73 R
    second ≈ 0.93 R, tail 0.16 R
*/

// Tapered, pointed hand outline: base width → tip, with a short counterweight tail
const handPath = (length: number, base: number, tail: number) => {
  const w = base / 2
  return [
    `M ${C - w} ${C + tail}`,
    `L ${C - w} ${C}`,
    `L ${C - w * 0.55} ${C - length + 4}`,
    `L ${C} ${C - length}`,
    `L ${C + w * 0.55} ${C - length + 4}`,
    `L ${C + w} ${C}`,
    `L ${C + w} ${C + tail}`,
    'Z',
  ].join(' ')
}

const HOUR = { length: 99, base: 6, tail: 10, lumeFrom: 54, lumeTo: 93, lumeWidth: 3 }
const MINUTE = { length: 137, base: 5, tail: 12, lumeFrom: 81, lumeTo: 131, lumeWidth: 2.6 }
const SECOND = { length: 168, tail: 29 }

const hourPath = handPath(HOUR.length, HOUR.base, HOUR.tail)
const minutePath = handPath(MINUTE.length, MINUTE.base, MINUTE.tail)

const hour = ref<SVGGElement | null>(null)
const minute = ref<SVGGElement | null>(null)
const second = ref<SVGGElement | null>(null)

defineExpose({ hour, minute, second })
</script>

<template>
  <g>
    <!-- Hour hand -->
    <g ref="hour">
      <path :d="hourPath" :fill="`url(#${ids.handMetal})`" stroke="#2a2c31" stroke-opacity="0.6" stroke-width="0.5" />
      <line
        :x1="C" :y1="C - HOUR.lumeFrom" :x2="C" :y2="C - HOUR.lumeTo"
        stroke="#ffffff" :stroke-width="HOUR.lumeWidth" stroke-linecap="round"
        :filter="`url(#${ids.lume})`"
      />
    </g>

    <!-- Minute hand -->
    <g ref="minute">
      <path :d="minutePath" :fill="`url(#${ids.handMetal})`" stroke="#2a2c31" stroke-opacity="0.6" stroke-width="0.5" />
      <line
        :x1="C" :y1="C - MINUTE.lumeFrom" :x2="C" :y2="C - MINUTE.lumeTo"
        stroke="#ffffff" :stroke-width="MINUTE.lumeWidth" stroke-linecap="round"
        :filter="`url(#${ids.lume})`"
      />
    </g>

    <!-- Second hand: hairline, cool silver -->
    <g ref="second">
      <line
        :x1="C" :y1="C + SECOND.tail" :x2="C" :y2="C - SECOND.length"
        stroke="#dfe3ea" stroke-opacity="0.9" stroke-width="0.9" stroke-linecap="round"
        :filter="`url(#${ids.soft})`"
      />
    </g>

    <!-- Pivot: dark metal cap, bright jewel -->
    <circle :cx="C" :cy="C" r="5.2" :fill="`url(#${ids.pivotMetal})`" stroke="#000" stroke-opacity="0.6" stroke-width="0.6" />
    <circle :cx="C" :cy="C" r="2.4" fill="#ffffff" :filter="`url(#${ids.lume})`" />
  </g>
</template>
