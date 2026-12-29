<script setup lang="ts">
import { useIntersectionObserver, useStorage } from '@vueuse/core';
import { useStyleStore } from '@/stores/style.store';

// KillerSetup's window: a still picture, and over it the film, which loads when the frame comes into view.
// It plays for everybody, whatever the system's animation setting is, like the apps do. Its button is the switch,
// and a visitor who paused it finds the still picture the next time.
const { t } = useI18n();
const styleStore = useStyleStore();
const look = computed(() => styleStore.isDarkTheme ? 'dark' : 'light');
const wanted = useStorage('kt-setup-film', true);
const frame = ref<HTMLElement>();
const film = ref<HTMLVideoElement>();
const seen = ref(false);
const playing = ref(false);
const started = ref(false);
const failed = ref(false);

// The other look is another film, which starts from the beginning.
watch(look, () => {
  playing.value = false;
  started.value = false;
});

const { stop } = useIntersectionObserver(frame, ([entry]) => {
  if (entry?.isIntersecting) {
    seen.value = true;
    stop();
  }
});

function onPlaying() {
  playing.value = true;
  started.value = true;
}

function toggle() {
  wanted.value = !playing.value;
  if (wanted.value) {
    film.value?.play().catch(() => {});
  }
  else {
    film.value?.pause();
  }
}
</script>

<template>
  <div ref="frame" class="setup-film">
    <img :src="`/brand/killersetup-eight-apps-${look}.webp`" :alt="t('pages.setup.filmAlt')" width="1720" height="1502">
    <template v-if="seen && !failed">
      <video :key="look" ref="film" :class="{ started }" aria-hidden="true" tabindex="-1" :autoplay="wanted" loop muted playsinline :preload="wanted ? 'auto' : 'none'" @playing="onPlaying" @pause="playing = false">
        <source :src="`/brand/killersetup-film-${look}.webm?v=2`" type="video/webm">
        <source :src="`/brand/killersetup-film-${look}.mp4?v=2`" type="video/mp4" @error="failed = true">
      </video>
      <button type="button" :class="{ playing, starting: wanted && !started }" :aria-label="t(playing ? 'pages.setup.filmPause' : 'pages.setup.filmPlay')" @click="toggle">
        <span><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4.5v15l12.5-7.5z'" /></svg></span>
      </button>
    </template>
  </div>
</template>

<style scoped>
/* The frame has the size of the window before anything in it has loaded. */
.setup-film { position: relative; width: 100%; aspect-ratio: 1720 / 1502; box-shadow: 0 10px 26px rgba(0, 0, 0, .4); }
.setup-film img, .setup-film video { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
/* The still picture shows the full box and the film starts with the empty one, so one fades into the other.
   The film is only 732 x 640, twice the size it's shown at, because browsers shrink a larger one so coarsely that
   the letters break up. */
.setup-film video { object-fit: fill; opacity: 0; transition: opacity .4s; }
.setup-film video.started { opacity: 1; }
/* The whole film is the button. Its symbol stands in the middle, and while the film plays it's seen only with the
   mouse over it or with the keyboard on it. A touch screen has no mouse, so there a tap brings it with the pause. */
.setup-film button { position: absolute; inset: 0; display: grid; place-items: center; width: 100%; height: 100%; padding: 0; border: 0; background: none; color: #fff; cursor: pointer; }
.setup-film button:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: 3px; }
.setup-film span { display: grid; place-items: center; width: calc(56px / var(--ui-scale)); aspect-ratio: 1; border: 1px solid rgba(255, 255, 255, .35); border-radius: 50%; background: rgba(0, 0, 0, .62); transition: opacity .2s; }
.setup-film svg { width: 48%; height: auto; fill: currentColor; }
.setup-film .playing span { opacity: 0; }
.setup-film .playing:focus-visible span { opacity: 1; }
@media (hover: hover) {
  .setup-film .playing:hover span { opacity: 1; }
}
/* The film is about to play by itself, so the symbol comes only if the browser doesn't let it. */
.setup-film .starting:not(.playing) span { animation: setup-film-symbol .2s 3s backwards; }
@keyframes setup-film-symbol { from { opacity: 0; } }
</style>
