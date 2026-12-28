<script setup lang="ts">
import { useIntersectionObserver, usePreferredReducedMotion } from '@vueuse/core';
import { useStyleStore } from '@/stores/style.store';

// KillerSetup's window: a still picture, and over it the film, which starts and ends on that picture.
// The film loads when the frame comes into view, and never for visitors who turned animations off.
const { t } = useI18n();
const styleStore = useStyleStore();
const look = computed(() => styleStore.isDarkTheme ? 'dark' : 'light');
const motion = usePreferredReducedMotion();
const frame = ref<HTMLElement>();
const film = ref<HTMLVideoElement>();
const seen = ref(false);
const playing = ref(false);
const failed = ref(false);
const hasFilm = computed(() => seen.value && !failed.value && motion.value !== 'reduce');

const { stop } = useIntersectionObserver(frame, ([entry]) => {
  if (entry?.isIntersecting) {
    seen.value = true;
    stop();
  }
});

function toggle() {
  if (playing.value) {
    film.value?.pause();
  }
  else {
    film.value?.play().catch(() => {});
  }
}
</script>

<template>
  <div ref="frame" class="setup-film">
    <img :src="`/brand/killersetup-five-apps-${look}.webp`" :alt="t('pages.setup.filmAlt')" width="1720" height="1502" loading="lazy">
    <template v-if="hasFilm">
      <video :key="look" ref="film" aria-hidden="true" tabindex="-1" autoplay loop muted playsinline preload="auto" @playing="playing = true" @pause="playing = false">
        <source :src="`/brand/killersetup-film-${look}.webm`" type="video/webm">
        <source :src="`/brand/killersetup-film-${look}.mp4`" type="video/mp4" @error="failed = true">
      </video>
      <button type="button" :aria-label="t(playing ? 'pages.setup.filmPause' : 'pages.setup.filmPlay')" @click="toggle">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4.5v15l12.5-7.5z'" /></svg>
      </button>
    </template>
  </div>
</template>

<style scoped>
/* The frame has the size of the window before anything in it has loaded. */
.setup-film { position: relative; width: min(100%, 860px); aspect-ratio: 1720 / 1502; margin: 0 auto; box-shadow: 0 10px 26px rgba(0, 0, 0, .4); }
.setup-film img, .setup-film video { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
/* Small, in the empty left column of the window, clear of its buttons and text. */
.setup-film button { position: absolute; top: 46%; left: 2.2%; display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 1px solid rgba(255, 255, 255, .35); border-radius: 50%; background: rgba(0, 0, 0, .62); color: #fff; cursor: pointer; }
.setup-film button:hover { border-color: var(--kt-accent); }
.setup-film button:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: 3px; }
.setup-film svg { width: 18px; height: 18px; fill: currentColor; }
</style>
