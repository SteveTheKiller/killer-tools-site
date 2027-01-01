<script setup lang="ts">
import { useIntersectionObserver } from '@vueuse/core';
import { useStyleStore } from '@/stores/style.store';

// KillerSetup's window as a moving picture: a still, and over it the film, which loads when the frame comes into view.
// It plays for everybody, whatever the system's animation setting is, like the apps do. Where the browser doesn't
// play it, the still picture stays.
const { t } = useI18n();
const styleStore = useStyleStore();
const look = computed(() => styleStore.isDarkTheme ? 'dark' : 'light');
const frame = ref<HTMLElement>();
const seen = ref(false);
const started = ref(false);
const failed = ref(false);

// The other look is another film, which starts from the beginning.
watch(look, () => {
  started.value = false;
});

const { stop } = useIntersectionObserver(frame, ([entry]) => {
  if (entry?.isIntersecting) {
    seen.value = true;
    stop();
  }
});
</script>

<template>
  <div ref="frame" class="setup-film">
    <img :src="`/brand/killersetup-eight-apps-${look}.webp?v=3`" :alt="t('pages.setup.filmAlt')" width="1720" height="1512">
    <video v-if="seen && !failed" :key="look" :class="{ started }" aria-hidden="true" tabindex="-1" autoplay loop muted playsinline preload="auto" @playing="started = true">
      <source :src="`/brand/killersetup-film-${look}.webm?v=3`" type="video/webm">
      <source :src="`/brand/killersetup-film-${look}.mp4?v=3`" type="video/mp4" @error="failed = true">
    </video>
  </div>
</template>

<style scoped>
/* The frame has the size of the window before anything in it has loaded. */
.setup-film { position: relative; width: 100%; aspect-ratio: 1720 / 1512; box-shadow: 0 10px 26px rgba(0, 0, 0, .4); }
.setup-film img, .setup-film video { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
/* The still picture shows the full box and the film starts with the empty one, so one fades into the other.
   The film is only 860 x 756, twice the size it's shown at, because browsers shrink a larger one so coarsely that
   the letters break up. The mouse goes through it to the picture, so the browser adds no buttons of its own. */
.setup-film video { object-fit: fill; opacity: 0; transition: opacity .4s; pointer-events: none; }
.setup-film video.started { opacity: 1; }
</style>
