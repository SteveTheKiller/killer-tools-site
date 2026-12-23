<script setup lang="ts">
import type { KtAccentKey, KtThemeKey } from '@/themes';
import { useEventListener, useStorage } from '@vueuse/core';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useStyleStore } from '@/stores/style.store';
import { ACCENT_THEMES, accentFamilyOf, ktAccents, ktThemes, THEME_DEFAULT_ACCENT } from '@/themes';
import { drawTrashPolkaInk, TP_WINDOW_SEED } from '@/utils/trash-polka-ink';
import { pageRect, toPagePx } from '@/utils/ui-scale';

const { t } = useI18n();
const styleStore = useStyleStore();

const ACCENT_ORDER: KtAccentKey[] = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'magenta'];

const ACCENT_LABEL_KEYS: Record<KtAccentKey, string> = {
  red: 'components.themeDots.accents.red',
  orange: 'components.themeDots.accents.orange',
  yellow: 'components.themeDots.accents.yellow',
  green: 'components.themeDots.accents.green',
  teal: 'components.themeDots.accents.teal',
  blue: 'components.themeDots.accents.blue',
  purple: 'components.themeDots.accents.purple',
  magenta: 'components.themeDots.accents.magenta',
};

function accentLabel(name: KtAccentKey) {
  return t(ACCENT_LABEL_KEYS[name]);
}

// Accents apply to the neutral themes (Dark / Light / Black) and Trash Polka
const accentsVisible = computed(() => ACCENT_THEMES.includes(styleStore.ktTheme));

const accentFamily = computed(() => accentFamilyOf(styleStore.ktTheme) ?? 'dark');

const effectiveAccent = computed(() =>
  styleStore.activeAccent || THEME_DEFAULT_ACCENT[styleStore.ktTheme] || 'teal');

// The theme dots for neutral themes show the shared neutral accent; Trash Polka's shows its own
function dotAccentFor(key: KtThemeKey) {
  return (key === 'trashpolka' ? styleStore.ktTpAccent : styleStore.ktAccent) || THEME_DEFAULT_ACCENT[key] || 'teal';
}

// Mobile: the six theme swatches collapse behind the current-theme circle
// to make room for the centered brand; tapping it expands the row.
const swatchesOpen = ref(false);
const currentTheme = computed(() => ktThemes.find(t => t.key === styleStore.ktTheme));
const pickerRef = ref<HTMLElement>();

// Accent popup (KillerScan style): opened from a single trigger circle
const popupOpen = ref(false);
const triggerRef = ref<HTMLElement>();

function closeFlyoutsOnOutsideClick(event: MouseEvent) {
  const target = event.target as Element;
  if (swatchesOpen.value && !pickerRef.value?.contains(target)) {
    swatchesOpen.value = false;
  }
  // The accent bar stays docked while you work, but another titlebar menu
  // (language, info, ...) opening under it closes it
  if (popupOpen.value && target.closest?.('.kt-titlebar-shell') && !triggerRef.value?.contains(target)) {
    popupOpen.value = false;
  }
}

onMounted(() => document.addEventListener('click', closeFlyoutsOnOutsideClick));
onBeforeUnmount(() => document.removeEventListener('click', closeFlyoutsOnOutsideClick));

// Only one of the theme flyout and the accent bar is open at a time
function toggleSwatches() {
  swatchesOpen.value = !swatchesOpen.value;
  if (swatchesOpen.value) {
    popupOpen.value = false;
  }
}

function selectTheme(key: KtThemeKey) {
  styleStore.setTheme(key);
  swatchesOpen.value = false;
}

// Film Grain: same switch and shortcut as the apps' theme menu (Alt+Shift+G).
const grainLabel = computed(() => t('components.themeDots.filmGrain'));

useEventListener(document, 'keydown', (e: KeyboardEvent) => {
  if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyG') {
    e.preventDefault();
    if (!e.repeat) {
      styleStore.toggleGrain();
    }
  }
});

function accentColor(name: KtAccentKey) {
  if (name === 'yellow' && accentFamily.value === 'light') {
    return '#FFD94D';
  }
  return ktAccents[accentFamily.value][name];
}

function themeDotAccent(theme: typeof ktThemes[number]) {
  const family = accentFamilyOf(theme.key);
  if (!family) {
    return theme.swatchAccent;
  }
  const accent = dotAccentFor(theme.key);
  if (family === 'light' && accent === 'yellow') {
    return '#FFD94D';
  }
  return ktAccents[family][accent];
}

// Trash Polka's swatch carries a crop of its own window ink in its accent, so it
// never reads as the plain Black swatch next to it.
const tpSwatchCache = new Map<string, string>();

function trashPolkaSwatch(accentHex: string) {
  const cached = tpSwatchCache.get(accentHex);
  if (cached) {
    return cached;
  }
  const n = Number.parseInt(accentHex.replace('#', ''), 16);
  const piece = drawTrashPolkaInk([(n >> 16) & 255, (n >> 8) & 255, n & 255], TP_WINDOW_SEED, 240, 240, 1);
  const thumb = document.createElement('canvas');
  thumb.width = 52;
  thumb.height = 52;
  const g = thumb.getContext('2d');
  let url = '';
  if (g) {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 52, 52);
    g.drawImage(piece, 0, 0, piece.width, piece.height, 0, 0, 52, 52);
    url = thumb.toDataURL();
  }
  piece.width = 0;
  tpSwatchCache.set(accentHex, url);
  return url;
}

function swatchStyle(theme: typeof ktThemes[number]) {
  const accent = themeDotAccent(theme);
  if (theme.key === 'trashpolka') {
    const url = trashPolkaSwatch(accent);
    if (url) {
      return { 'background': `${theme.swatchBg} url('${url}') center / cover`, '--sw-accent': 'transparent' };
    }
  }
  return { 'background': theme.swatchBg, '--sw-accent': accent };
}

// Accent popup docks to the top rail (KillerPDF annotation-bar behavior):
//    fixed y, drags left/right along that row only, x position persisted.
// Rail height: top of the bar flush with the top of the content pane
const popupTop = ref(72);
const popupX = useStorage('kt-accent-popup-x', -1);
const popupRef = ref<HTMLElement>();

// Drag range: contained within the content pane, a few px inside the left
// border, and never past the pane scrollbar on the right
const railMinX = ref(8);
const railMaxX = ref(1000);

function measureRail() {
  const pane = document.querySelector('.n-layout.content');
  if (pane) {
    const rect = pageRect(pane);
    const popupW = popupRef.value?.offsetWidth ?? 250;
    popupTop.value = Math.round(rect.top);
    railMinX.value = Math.round(rect.left + 6);
    railMaxX.value = Math.max(railMinX.value, Math.round(rect.right - popupW - 18));
  }
}

function clampX(x: number) {
  return Math.min(Math.max(x, railMinX.value), railMaxX.value);
}

async function togglePopup() {
  popupOpen.value = !popupOpen.value;
  if (!popupOpen.value) {
    return;
  }
  swatchesOpen.value = false;
  await nextTick();
  measureRail();
  if (popupX.value < 0) {
    // First open: anchor near the trigger, on the rail
    popupX.value = clampX(triggerRef.value ? pageRect(triggerRef.value).right - 250 : 100);
  }
  else {
    // Saved position: re-clamp in case the window shrank since last session
    popupX.value = clampX(popupX.value);
  }
}

function startDrag(e: PointerEvent) {
  e.preventDefault();
  measureRail(); // refresh bounds in case the window was resized
  document.body.style.userSelect = 'none'; // no text selection while dragging
  const offX = toPagePx(e.clientX) - popupX.value;
  const move = (ev: PointerEvent) => {
    popupX.value = clampX(toPagePx(ev.clientX) - offX);
  };
  const up = () => {
    document.body.style.userSelect = '';
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}
</script>

<template>
  <div ref="pickerRef" class="chrome-pickers">
    <!-- Accent trigger (app style): one slightly larger circle in the current
         accent; clicking opens the draggable accent popup -->
    <button
      v-if="accentsVisible"
      ref="triggerRef"
      class="acc-trigger"
      :style="{ background: accentColor(effectiveAccent) }"
      :title="t('components.themeDots.accentColor')"
      :aria-label="t('components.themeDots.accentColor')"
      :aria-expanded="popupOpen"
      @click="togglePopup"
    />

    <!-- Mobile-only collapse trigger: shows the current theme, expands the row -->
    <button
      class="swatch sm-theme-trigger"
      :style="currentTheme ? swatchStyle(currentTheme) : undefined"
      :title="t('components.themeDots.theme')"
      :aria-label="t('components.themeDots.toggleThemeSwatches')"
      :aria-expanded="swatchesOpen"
      @click="toggleSwatches"
    />

    <!-- Theme swatches, ported from the landing-page picker -->
    <div class="tgrp" :class="{ 'tgrp-open': swatchesOpen }" role="group" :aria-label="t('components.themeDots.theme')">
      <button
        v-for="theme in ktThemes"
        :key="theme.key"
        class="swatch"
        :style="swatchStyle(theme)"
        :title="t(`components.themeDots.themes.${theme.key}`)"
        :aria-label="t(`components.themeDots.themes.${theme.key}`)"
        :aria-pressed="styleStore.ktTheme === theme.key"
        @click="selectTheme(theme.key)"
      />
      <!-- Film Grain: its own row under the swatches, behind a faded rule (apps' theme menu) -->
      <div class="tgrp-sep" aria-hidden="true" />
      <n-checkbox
        class="tgrp-grain"
        :checked="styleStore.ktGrain"
        :title="`${grainLabel} (Alt+Shift+G)`"
        @update:checked="styleStore.setGrain"
      >
        {{ grainLabel }}
      </n-checkbox>
    </div>

    <!-- Accent popup: floating, draggable by the grip, position saved -->
    <Teleport to="body">
      <Transition name="acc-popup-fade">
        <div
          v-if="popupOpen && accentsVisible"
          ref="popupRef"
          class="acc-popup"
          :style="{ left: `${popupX}px`, top: `${popupTop}px` }"
          role="group"
          :aria-label="t('components.themeDots.accentColorPicker')"
        >
          <span class="acc-popup-grip" :title="t('components.themeDots.dragToMove')" @pointerdown="startDrag">
            <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" aria-hidden="true">
              <circle cx="2.5" cy="2" r="1.3" /><circle cx="7.5" cy="2" r="1.3" />
              <circle cx="2.5" cy="7" r="1.3" /><circle cx="7.5" cy="7" r="1.3" />
              <circle cx="2.5" cy="12" r="1.3" /><circle cx="7.5" cy="12" r="1.3" />
            </svg>
          </span>
          <span class="acc-popup-label">{{ t('components.themeDots.accentLabel') }}</span>
          <button
            v-for="name in ACCENT_ORDER"
            :key="name"
            class="acc"
            :class="{ 'acc-yellow': name === 'yellow' }"
            :style="{ background: accentColor(name) }"
            :title="accentLabel(name)"
            :aria-label="t('components.themeDots.accentNamed', { name: accentLabel(name) })"
            :aria-pressed="effectiveAccent === name"
            @click="styleStore.setAccent(name)"
          />
          <button class="acc-popup-close" :aria-label="t('components.themeDots.closeAccentPicker')" @click="popupOpen = false">
            ×
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style lang="less" scoped>
.chrome-pickers {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-right: 12px;
  position: relative;
}

.tgrp {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* Accent trigger: slightly larger than the theme swatches (app style) */
.acc-trigger {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid rgba(255, 255, 255, 0.22);
  padding: 0;
  flex-shrink: 0;
  transition: transform 0.12s, border-color 0.12s, box-shadow 0.12s;

  &:hover {
    transform: scale(1.12);
    border-color: rgba(255, 255, 255, 0.45);
  }

  &[aria-expanded='true'] {
    box-shadow: 0 0 0 2px var(--kt-accent);
  }
}

/* Theme swatches (19px, ring + inner accent dot) */
.swatch {
  width: 19px;
  height: 19px;
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid rgba(255, 255, 255, 0.22);
  padding: 0;
  position: relative;
  transition: transform 0.12s, border-color 0.12s;
  flex-shrink: 0;

  &:hover {
    transform: scale(1.15);
  }

  &[aria-pressed='true'] {
    border-color: var(--kt-accent);
    box-shadow: 0 0 0 2px var(--kt-accent);
  }

  &::after {
    content: '';
    position: absolute;
    inset: 4px;
    border-radius: 50%;
    background: var(--sw-accent);
  }
}

/* Accent dots inside the popup */
.acc {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  cursor: pointer;
  border: 1px solid rgba(255, 255, 255, 0.25);
  padding: 0;
  transition: transform 0.12s, box-shadow 0.12s;
  flex-shrink: 0;

  &:hover {
    transform: scale(1.2);
  }

  &[aria-pressed='true'] {
    box-shadow: 0 0 0 2px var(--kt-accent);
  }
}

html:not(.dark) .acc-yellow {
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.55));
}

html:not(.dark) .swatch,
html:not(.dark) .acc,
html:not(.dark) .acc-trigger {
  border-color: rgba(0, 0, 0, 0.25);
}

/* Use the compact theme picker at every width. */
.sm-theme-trigger {
  display: block;
  width: 26px;
  height: 26px;
}

.tgrp {
  display: none;
  gap: 5px;
}

.tgrp.tgrp-open {
  display: flex;
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  z-index: 4000;
  width: 170px;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  border: 1px solid var(--kt-menu-border, #404040);
  border-radius: 9px;
  background: var(--kt-modal) var(--kt-grain-img) repeat;
  background-size: 256px 256px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.48);
}

/* Film Grain row: full width under the swatch grid */
.tgrp-sep {
  flex-basis: 100%;
  height: 1px;
  margin-top: 2px;
  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.18) 15%, rgba(255, 255, 255, 0.18) 85%, transparent 100%);
}
html:not(.dark) .tgrp-sep {
  background: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.18) 15%, rgba(0, 0, 0, 0.18) 85%, transparent 100%);
}

.tgrp-grain {
  flex-basis: 100%;
  justify-content: center;

  :deep(.n-checkbox__label) {
    font-family: var(--kt-font-ui);
  }
}

/* Tighten the surrounding controls on narrow headers. */
@media (max-width: 952px) {
  .chrome-pickers {
    margin-right: 6px;
  }

  .sm-theme-trigger {
    display: block;
    width: 26px;
    height: 26px;
  }

  .tgrp {
    display: none;
    gap: 5px;
  }

  .tgrp.tgrp-open {
    display: flex;
    position: absolute;
    top: calc(100% + 10px);
    right: 0;
    z-index: 4000;
    width: 170px;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    padding: 12px;
    border: 1px solid var(--kt-menu-border, #404040);
    border-radius: 9px;
    background: var(--kt-modal) var(--kt-grain-img) repeat;
    background-size: 256px 256px;
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.48);
  }

  .swatch:not(.sm-theme-trigger) {
    width: 15px;
    height: 15px;
  }

  .acc-trigger {
    width: 20px;
    height: 20px;
  }
}

/* Phones in a right-to-left language have the theme button near the left edge, so the
   menu opens rightward from it to stay on the screen */
@media (max-width: 765px) {
  html[dir='rtl'] .tgrp.tgrp-open {
    right: auto;
    left: 0;
  }
}
</style>

<style lang="less">
/* Popup is teleported to <body>, so its chrome lives unscoped. Family menu
   look: grained modal surface, neutral menu border, rounded, drop shadow. */
.acc-popup {
  position: fixed;
  z-index: 4000;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  /* Docked to the pane's top edge: square on top, rounded below */
  border-radius: 0 0 9px 9px;
  background: var(--kt-modal, #111111) var(--kt-grain-img, url('/grain-a12.png')) repeat;
  background-size: 256px 256px;
  border: 1px solid var(--kt-menu-border, #404040);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
}

.acc-popup-grip {
  display: inline-flex;
  align-items: center;
  color: rgba(255, 255, 255, 0.35);
  cursor: grab;
  touch-action: none;
  padding: 2px;

  &:active {
    cursor: grabbing;
  }
}

.acc-popup-label {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.75);
  user-select: none;
}

.acc-popup-close {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.4);
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
  padding: 2px 4px;
  transition: color 0.12s;

  &:hover {
    color: var(--kt-accent);
  }
}

html:not(.dark) .acc-popup-grip { color: rgba(0, 0, 0, 0.35); }
html:not(.dark) .acc-popup-label { color: rgba(0, 0, 0, 0.65); }
html:not(.dark) .acc-popup-close { color: rgba(0, 0, 0, 0.4); }

.acc-popup-fade-enter-active,
.acc-popup-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.acc-popup-fade-enter-from,
.acc-popup-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
