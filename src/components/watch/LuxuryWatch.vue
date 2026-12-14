<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, useId } from 'vue'
import gsap from 'gsap'
import WatchMarkers from './WatchMarkers.vue'
import WatchHands from './WatchHands.vue'
import WatchBezel from './WatchBezel.vue'
import type { WatchProps } from './watch.types'
import { VIEWBOX, C, REFERENCE_TIME, handAngles, parseTime, makeIds } from './watch.utils'

/*
  A watch drawn in light. There is no visible dial: everything is pure black
  except what the hands light up —
    · second hand → the ring, ticks and minute numbers, 2 seconds either side
    · minute hand → the ring, ticks and minute numbers, 3 minutes either side
    · hour hand   → its hour numeral, plus a 5% glimmer on the ring
  The light windows travel with the hands, in real time, all the way round.
*/

const props = withDefaults(defineProps<WatchProps>(), {
  mode: 'realtime',
  startTime: REFERENCE_TIME,
  intro: true,
})

const ids = makeIds(`watch-${useId()}`)

const root = ref<SVGSVGElement | null>(null)
const hands = ref<InstanceType<typeof WatchHands> | null>(null)
const ring = ref<InstanceType<typeof WatchBezel> | null>(null)

// ── Time source ──
const base = parseTime(props.startTime)
const startedAt = performance.now()
const currentTime = (): Date => {
  if (props.mode === 'realtime') return new Date()
  if (props.mode === 'fixed') return base
  return new Date(base.getTime() + (performance.now() - startedAt))
}

// The lit hour numeral only depends on the hour hand; refresh it when the
// hand has moved a visible amount (about every 2 minutes), not every frame.
const litHour = ref(handAngles(currentTime()).hour)

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Setter = (v: number) => void
let setters: {
  hour: Setter; minute: Setter; second: Setter
  hourWindow: Setter; minuteWindow: Setter; secondWindow: Setter
} | null = null
let introTween: gsap.core.Tween | null = null

const update = () => {
  if (!setters) return
  const a = handAngles(currentTime())
  setters.hour(a.hour)
  setters.minute(a.minute)
  setters.second(a.second)
  setters.hourWindow(a.hour)
  setters.minuteWindow(a.minute)
  setters.secondWindow(a.second)
  if (Math.abs(a.hour - litHour.value) >= 1) litHour.value = a.hour
}

onMounted(() => {
  const h = hands.value
  const r = ring.value
  if (!h?.hour || !h.minute || !h.second || !r?.hourWindow || !r.minuteWindow || !r.secondWindow) return

  const targets = [h.hour, h.minute, h.second, r.hourWindow, r.minuteWindow, r.secondWindow]
  // Every hand and light window turns around the same pivot (viewBox coordinates)
  gsap.set(targets, { svgOrigin: `${C} ${C}` })
  const rot = (el: SVGGElement) => gsap.quickSetter(el, 'rotation', 'deg') as Setter
  setters = {
    hour: rot(h.hour),
    minute: rot(h.minute),
    second: rot(h.second),
    hourWindow: rot(r.hourWindow),
    minuteWindow: rot(r.minuteWindow),
    secondWindow: rot(r.secondWindow),
  }

  // Place everything before the first paint, so there's no jump on load
  update()

  if (props.mode !== 'fixed') gsap.ticker.add(update)

  if (props.intro && !reducedMotion && root.value) {
    introTween = gsap.fromTo(
      root.value,
      { opacity: 0 },
      { opacity: 1, duration: 1.2, ease: 'power2.out' },
    )
  }
})

onBeforeUnmount(() => {
  gsap.ticker.remove(update)
  introTween?.kill()
})
</script>

<template>
  <svg
    ref="root"
    class="luxury-watch block w-full h-auto aspect-square overflow-visible"
    :class="{ 'is-intro': props.intro && !reducedMotion }"
    :viewBox="`0 0 ${VIEWBOX} ${VIEWBOX}`"
    role="img"
    aria-label="Analogue watch showing the current time"
  >
    <defs>
      <!--
        Filters use userSpaceOnUse with a fixed region. The default
        (objectBoundingBox) collapses to zero width on a straight vertical
        line, which makes a hand vanish instead of glowing.
      -->
      <filter :id="ids.lume" filterUnits="userSpaceOnUse" x="0" y="0" :width="VIEWBOX" :height="VIEWBOX">
        <feGaussianBlur stdDeviation="2.2" result="b" />
        <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.85 0" result="glow" />
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter :id="ids.soft" filterUnits="userSpaceOnUse" x="0" y="0" :width="VIEWBOX" :height="VIEWBOX">
        <feGaussianBlur stdDeviation="1.2" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      <!-- Hand metal: graphite, almost lost in the dark; only the lume reads -->
      <linearGradient :id="ids.handMetal" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#1c1d21" />
        <stop offset="0.5" stop-color="#121316" />
        <stop offset="1" stop-color="#0a0a0c" />
      </linearGradient>
      <!-- Pivot cap -->
      <radialGradient :id="ids.pivotMetal" cx="0.35" cy="0.35" r="0.75">
        <stop offset="0" stop-color="#3a3d44" />
        <stop offset="0.5" stop-color="#16171a" />
        <stop offset="1" stop-color="#050506" />
      </radialGradient>
    </defs>

    <WatchBezel ref="ring" :ids="ids" />
    <WatchMarkers :ids="ids" :hour-angle="litHour" />
    <WatchHands ref="hands" :ids="ids" />
  </svg>
</template>

<style scoped>
/* Hidden until GSAP fades it in, so it never flashes at full brightness */
.luxury-watch.is-intro {
  opacity: 0;
}
</style>
