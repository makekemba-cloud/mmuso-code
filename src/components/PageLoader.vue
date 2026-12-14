<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import LuxuryWatch from './watch/LuxuryWatch.vue'

// How long the loader stays up before the site opens (unless the visitor holds it)
const LOADER_MS = 3000

const loading = ref(true)
// True once the visitor chose to stay: the auto-close is cancelled
const held = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

const close = () => {
  clearTimeout(timer)
  loading.value = false
}

const stay = () => {
  clearTimeout(timer)
  held.value = true
}

// Escape also continues to the site once the clock is held
const onKey = (e: KeyboardEvent) => {
  if (held.value && e.key === 'Escape') close()
}

onMounted(() => {
  timer = setTimeout(close, LOADER_MS)
  window.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  clearTimeout(timer)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <Transition name="loader-fade">
    <div
      v-if="loading"
      class="fixed inset-0 z-[9999] bg-black flex items-center justify-center overflow-hidden"
      role="status"
      aria-label="Loading"
    >
      <div class="w-[min(84vw,78vh,520px)]">
        <LuxuryWatch mode="realtime" />
      </div>

      <!-- Hold / continue: quiet until hovered, like the unlit parts of the watch -->
      <button
        type="button"
        class="hold-btn absolute bottom-[max(2rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2"
        :class="{ 'is-held': held }"
        @click="held ? close() : stay()"
      >
        <span class="hold-icon" aria-hidden="true">
          <!-- pause → arrow -->
          <svg v-if="!held" viewBox="0 0 12 12"><rect x="3" y="2.5" width="2" height="7" rx="0.6" /><rect x="7" y="2.5" width="2" height="7" rx="0.6" /></svg>
          <svg v-else viewBox="0 0 12 12"><path d="M3 6h5.5M6 3.2 8.8 6 6 8.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </span>
        <span>{{ held ? 'Continue to site' : 'Stay here' }}</span>
      </button>
    </div>
  </Transition>
</template>

<style scoped>
.loader-fade-leave-active {
  transition: opacity 0.6s ease;
}
.loader-fade-leave-to {
  opacity: 0;
}

.hold-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 1.1rem 0.6rem 0.75rem;
  border-radius: 9999px;
  border: 1px solid rgba(244, 246, 250, 0.14);
  background: transparent;
  color: rgba(244, 246, 250, 0.55);
  font-size: 0.8125rem;
  letter-spacing: 0.02em;
  cursor: pointer;
  opacity: 0;
  animation: hold-in 0.8s ease-out 0.6s forwards;
  transition: color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
  -webkit-tap-highlight-color: transparent;
}

/* Lit like the watch: white text and a soft glow, no fill */
.hold-btn:hover,
.hold-btn:focus-visible,
.hold-btn.is-held {
  color: #f4f6fa;
  border-color: rgba(244, 246, 250, 0.45);
  box-shadow: 0 0 18px rgba(244, 246, 250, 0.12);
  outline: none;
}

.hold-btn:focus-visible {
  box-shadow: 0 0 0 2px #000, 0 0 0 3px rgba(244, 246, 250, 0.7);
}

.hold-icon {
  display: grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 9999px;
  border: 1px solid currentColor;
}
.hold-icon svg {
  width: 0.75rem;
  height: 0.75rem;
  fill: currentColor;
}

@keyframes hold-in {
  to { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .hold-btn {
    animation: none;
    opacity: 1;
  }
}
</style>
