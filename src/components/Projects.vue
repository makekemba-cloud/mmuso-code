<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import axios from 'axios';

interface Project {
  _id?: string;
  title: string;
  image: string;          // mapped from imageUrl
  description: string;
  underDevelopment?: boolean;
  liveUrl?: string;
  codeUrl?: string;       // mapped from githubUrl
}

const projects = ref<Project[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);

const fetchProjects = async () => {
  loading.value = true;
  error.value = null;
  try {
    const res = await axios.get('/api/projects');
    // Map backend fields to frontend expected names
    projects.value = res.data.map((p: any) => ({
      title: p.title,
      image: p.imageUrl,
      description: p.description,
      inProduction: p.inProduction,
      underDevelopment: p.underDevelopment,
      liveUrl: p.liveUrl,
      codeUrl: p.githubUrl,
    }));
  } catch (err) {
    console.error('Failed to fetch projects:', err);
    error.value = 'Failed to load projects. Please try again later.';
  } finally {
    loading.value = false;
  }
};

// ── Coverflow carousel ──
const active = ref(0);
const paused = ref(false);
let autoplayTimer: ReturnType<typeof setInterval> | undefined;
let touchStartX = 0;

// Signed distance from the centre card, wrapping around so the carousel loops
const offsetOf = (i: number) => {
  const n = projects.value.length;
  let d = i - active.value;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
};

// Per-position look: index = distance from the centre card (0, 1, 2).
// Spacing tightens toward the edges so all 5 cards fit in the window.
const SHIFT = [0, 45, 75];          // % of card width, sideways
const DEPTH = [0, 140, 260];        // px pushed back
const SCALE = [1, 0.85, 0.74];
const BRIGHTNESS = [1, 0.75, 0.55];
const ANGLE = 40;                   // deg side cards turn in

const cardStyle = (i: number) => {
  const d = offsetOf(i);
  const abs = Math.abs(d);
  const hidden = abs > 2;
  const k = Math.min(abs, 2);
  const s = Math.sign(d);
  return {
    transform: `translateX(${s * SHIFT[k]!}%) translateZ(${-DEPTH[k]!}px) rotateY(${-s * ANGLE}deg) scale(${SCALE[k]})`,
    zIndex: String(10 - abs),
    opacity: hidden ? '0' : '1',
    pointerEvents: (hidden ? 'none' : 'auto') as 'none' | 'auto',
    filter: abs === 0 ? 'none' : `brightness(${BRIGHTNESS[k]})`,
  };
};

const AUTOPLAY_MS = 5000;

const startAutoplay = () => {
  clearInterval(autoplayTimer);
  if (reducedMotion) return;
  autoplayTimer = setInterval(() => {
    if (!paused.value && projects.value.length > 1) {
      active.value = (active.value + 1) % projects.value.length;
    }
  }, AUTOPLAY_MS);
};

const go = (i: number) => {
  const n = projects.value.length;
  if (!n) return;
  active.value = ((i % n) + n) % n;
  startAutoplay(); // give the visitor a full interval after they navigate
};
const next = () => go(active.value + 1);
const prev = () => go(active.value - 1);

const projectLink = (p: Project) => p.liveUrl || p.codeUrl;

const openProject = (p: Project) => {
  const url = projectLink(p);
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
};

// Side card → bring it to the front. Front card → open the project.
const onCardClick = (i: number) => {
  const project = projects.value[i];
  if (!project) return;
  if (i === active.value) openProject(project);
  else go(i);
};

const onTouchStart = (e: TouchEvent) => {
  touchStartX = e.touches[0]?.clientX ?? 0;
  paused.value = true;
};
const onTouchEnd = (e: TouchEvent) => {
  const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX;
  if (dx < -40) next();
  else if (dx > 40) prev();
  paused.value = false;
};

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

onMounted(() => {
  fetchProjects();
  startAutoplay();
});

onBeforeUnmount(() => clearInterval(autoplayTimer));
</script>

<template>
  <section id="projects" class="relative py-16 md:py-24 bg-gradient-to-b from-black via-[#050816] to-black overflow-hidden">
      
    <!-- Floating glowing orbs – reduced opacity on mobile -->
    <div class="absolute inset-0 pointer-events-none">
      <div class="absolute top-20 left-1/4 w-80 h-80 bg-blue-500/10 rounded-full blur-[100px] opacity-50 md:opacity-100"></div>
      <div class="absolute bottom-20 right-10 w-96 h-96 bg-indigo-500/10 rounded-full blur-[120px] opacity-50 md:opacity-100"></div>
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#2563EB]/5 rounded-full blur-3xl opacity-50 md:opacity-100"></div>
    </div>

    <!-- Subtle grid overlay -->
    <div class="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%233b82f6\' fill-opacity=\'0.02\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-30 pointer-events-none"></div>

    <div class="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">

      <!-- Divider line with pill – responsive -->
      <div class="relative mb-8 md:mb-12 flex items-center justify-center">
        <div class="flex-grow h-px bg-gradient-to-r from-transparent via-gray-700 to-transparent"></div>
        <span class="mx-4 sm:mx-6 px-2 sm:px-4 py-1 text-[10px] sm:text-xs uppercase tracking-wider text-gray-400 bg-[#050816] border border-gray-700 rounded-full backdrop-blur-sm whitespace-nowrap">
          Our Portfolio
        </span>
        <div class="flex-grow h-px bg-gradient-to-r from-transparent via-gray-700 to-transparent"></div>
      </div>

      <!-- Badge (responsive text) -->
      <div class="flex justify-center mb-4">
        <span class="section-badge">
          <span class="pulse-dot"></span>
          <span class="text-xs sm:text-sm text-[#2563EB] font-semibold">Featured Work</span>
        </span>
      </div>

      <h2 class="text-3xl sm:text-4xl md:text-5xl font-bold text-center text-white mb-4">
        Projects we are <span class="text-[#2563EB]">proud of</span>
      </h2>

      <p class="text-center text-gray-400 max-w-2xl mx-auto mb-12 md:mb-16 text-sm sm:text-base md:text-lg">
        A selection of real-world systems built with modern frameworks and scalable architecture.
      </p>

      <!-- Loading & Error States -->
      <div v-if="loading" class="text-center py-12">
        <div class="inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p class="text-gray-400 mt-4 text-sm">Loading projects...</p>
      </div>

      <div v-else-if="error" class="text-center py-12">
        <p class="text-red-400">{{ error }}</p>
      </div>

      <!-- Coverflow carousel -->
      <div
        v-else-if="projects.length"
        class="relative"
        aria-roledescription="carousel"
        aria-label="Projects"
        @keydown.left.prevent="prev"
        @keydown.right.prevent="next"
        @mouseenter="paused = true"
        @mouseleave="paused = false"
      >
        <!-- Viewport: full width on mobile, contained with faded edges on larger screens -->
        <div class="coverflow-viewport">
        <!-- Stage -->
        <div
          class="coverflow-stage relative"
          @touchstart.passive="onTouchStart"
          @touchend="onTouchEnd"
        >
          <!-- Invisible spacer: gives the stage the same 16:9 height as a card -->
          <div class="card-size invisible mx-auto" aria-hidden="true"></div>

          <article
            v-for="(project, i) in projects"
            :key="project._id ?? project.title"
            class="card-size coverflow-card absolute top-0 inset-x-0 mx-auto"
            :class="{ 'is-center': i === active, 'has-link': !!projectLink(project) }"
            :style="cardStyle(i)"
            :role="i === active && projectLink(project) ? 'link' : 'button'"
            :tabindex="i === active ? 0 : -1"
            :aria-label="i === active ? `Open ${project.title}` : `Show ${project.title}`"
            @click="onCardClick(i)"
            @keydown.enter.prevent="onCardClick(i)"
          >
            <div class="card-inner group relative h-full bg-[#0a0a0a] rounded-2xl border overflow-hidden">
              <!-- Full-bleed image -->
              <img
                :src="project.image"
                :alt="project.title"
                class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                draggable="false"
              />
              <!-- Darken toward the bottom so the text stays readable -->
              <div class="card-shade absolute inset-0"></div>

              <!-- Top row: status + open hint -->
              <div class="absolute top-3 inset-x-3 flex items-start justify-between gap-2">
                <span v-if="project.underDevelopment" class="px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-medium rounded-full bg-gradient-to-r from-yellow-500 to-amber-600 text-black shadow-md">
                  Development
                </span>
                <span
                  v-if="projectLink(project)"
                  class="open-hint ml-auto w-8 h-8 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-xs shadow-lg shadow-blue-500/30"
                  aria-hidden="true"
                >
                  <i class="fas fa-arrow-up-right-from-square"></i>
                </span>
              </div>

              <!-- Bottom: title always, description on hover -->
              <div class="absolute inset-x-0 bottom-0 p-3 sm:p-5 md:p-6">
                <h3 class="card-title text-base sm:text-xl md:text-2xl font-bold text-white leading-tight">
                  {{ project.title }}
                </h3>
                <div class="card-desc">
                  <p class="text-gray-300 text-[11px] sm:text-sm leading-relaxed line-clamp-2 sm:line-clamp-3 pt-1 sm:pt-2">
                    {{ project.description }}
                  </p>
                </div>
              </div>
            </div>
          </article>
        </div>
        </div>

        <!-- Controls -->
        <div v-if="projects.length > 1" class="mt-8 flex items-center justify-center gap-5">
          <button
            type="button"
            @click="prev"
            aria-label="Previous project"
            class="w-10 h-10 rounded-full border border-gray-700 text-gray-300 hover:border-[#2563EB] hover:text-white hover:bg-[#2563EB]/20 transition-colors"
          >
            <i class="fas fa-chevron-left"></i>
          </button>

          <div class="flex items-center gap-2">
            <button
              v-for="(project, i) in projects"
              :key="'dot-' + (project._id ?? project.title)"
              type="button"
              @click="go(i)"
              :aria-label="`Go to ${project.title}`"
              :aria-current="i === active"
              class="h-2 rounded-full transition-all duration-300"
              :class="i === active ? 'w-6 bg-[#2563EB]' : 'w-2 bg-gray-700 hover:bg-gray-500'"
            ></button>
          </div>

          <button
            type="button"
            @click="next"
            aria-label="Next project"
            class="w-10 h-10 rounded-full border border-gray-700 text-gray-300 hover:border-[#2563EB] hover:text-white hover:bg-[#2563EB]/20 transition-colors"
          >
            <i class="fas fa-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Reuse global badge/pulse styles */
.section-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: rgba(37, 99, 235, 0.1);
  backdrop-filter: blur(4px);
  padding: 0.25rem 1rem;
  border-radius: 9999px;
  border: 1px solid rgba(37, 99, 235, 0.3);
}

.pulse-dot {
  display: inline-block;
  width: 0.5rem;
  height: 0.5rem;
  background-color: #3b82f6;
  border-radius: 50%;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(1.2); }
}

/* ── Coverflow carousel ──
   Centre card faces the viewer; neighbours angle in toward it, pushed back
   and dimmed. Transforms are set per-card from the script (cardStyle). */
/* No transform-style: preserve-3d here on purpose — it made the stage itself a
   plane at z=0 that sat in front of the pushed-back side cards and swallowed
   their clicks. Plain perspective + z-index gives the same look. */
.coverflow-stage {
  perspective: 1400px;
}

/* Laptop and up: keep the carousel in a centred window with breathing room
   on the sides; outer cards fade out at the edges as they shuffle. */
@media (min-width: 768px) {
  .coverflow-viewport {
    max-width: 1100px;
    margin-inline: auto;
    overflow-x: clip;
    padding-block: 1.5rem; /* room for the hover lift + glow */
    margin-block: -1.5rem;
    -webkit-mask-image: linear-gradient(to right, transparent 0, #000 5%, #000 95%, transparent 100%);
    mask-image: linear-gradient(to right, transparent 0, #000 5%, #000 95%, transparent 100%);
  }
}

/* PC: use the full content width (the page container already gives side margins) */
@media (min-width: 1024px) {
  .coverflow-viewport { max-width: none; }
}

/* Laptop-screenshot shape (16:9). Width drives height, so screenshots show uncropped. */
.card-size {
  width: min(300px, 78vw);
  aspect-ratio: 16 / 9;
}
@media (min-width: 640px) {
  .card-size { width: 460px; }
}
@media (min-width: 768px) {
  .card-size { width: 440px; }
}
/* PC: cards grow with the screen so the carousel fills the width
   (480px on a small laptop → 620px on large monitors) */
@media (min-width: 1024px) {
  .card-size { width: clamp(480px, 44vw, 620px); }
}

.coverflow-card {
  cursor: pointer;
  outline: none;
  transition:
    transform 0.7s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.5s ease,
    filter 0.7s ease;
  will-change: transform;
  -webkit-tap-highlight-color: transparent;
}

/* Front card with nothing to open */
.coverflow-card.is-center:not(.has-link) {
  cursor: default;
}

.card-inner {
  border-color: rgba(255, 255, 255, 0.12); /* faint light edge so card outlines stay visible */
  box-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.45);
  transition: transform 0.4s ease, border-color 0.4s ease, box-shadow 0.4s ease;
}

.card-shade {
  background: linear-gradient(
    to top,
    rgba(5, 5, 10, 0.85) 0%,
    rgba(5, 5, 10, 0.35) 25%,
    rgba(5, 5, 10, 0) 45%
  );
  transition: background 0.4s ease;
}

.card-title {
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.6);
  transition: color 0.3s ease;
}

/* Description: collapsed until hover (grid-rows trick animates to auto height) */
.card-desc {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: grid-template-rows 0.4s ease, opacity 0.3s ease;
}
.card-desc > p {
  overflow: hidden;
  min-height: 0;
}

.open-hint {
  opacity: 0;
  transform: scale(0.6);
  transition: opacity 0.3s ease, transform 0.3s ease;
}

/* Front card: blue glow */
.is-center .card-inner {
  border-color: rgba(37, 99, 235, 0.5);
  box-shadow:
    0 10px 24px -10px rgba(0, 0, 0, 0.5),
    0 0 18px rgba(37, 99, 235, 0.15);
}

/* Title turns blue on hover (any card) */
.coverflow-card:hover .card-title,
.coverflow-card:focus-visible .card-title {
  color: #3b82f6;
}

/* Front card hover / keyboard focus: lift, reveal description + open hint */
.is-center:hover .card-inner,
.is-center:focus-visible .card-inner {
  transform: translateY(-8px);
  border-color: rgba(37, 99, 235, 0.8);
  box-shadow:
    0 14px 28px -10px rgba(0, 0, 0, 0.55),
    0 0 24px rgba(37, 99, 235, 0.25);
}
.is-center:hover .card-shade,
.is-center:focus-visible .card-shade {
  background: linear-gradient(
    to top,
    rgba(5, 5, 10, 0.92) 0%,
    rgba(5, 5, 10, 0.55) 40%,
    rgba(5, 5, 10, 0) 70%
  );
}
.is-center:hover .card-desc,
.is-center:focus-visible .card-desc {
  grid-template-rows: 1fr;
  opacity: 1;
}
.is-center:hover .open-hint,
.is-center:focus-visible .open-hint {
  opacity: 1;
  transform: scale(1);
}

/* Touch screens can't hover: show description + hint on the front card */
@media (hover: none) {
  .is-center .card-desc {
    grid-template-rows: 1fr;
    opacity: 1;
  }
  .is-center .open-hint {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .coverflow-card,
  .card-inner,
  .card-desc,
  .open-hint { transition: none; }
}
</style>
