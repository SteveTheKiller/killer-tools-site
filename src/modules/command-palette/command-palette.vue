<script setup lang="ts">
import type { PaletteOption } from './command-palette.types';
import _ from 'lodash';
import { storeToRefs } from 'pinia';
import { useStyleStore } from '@/stores/style.store';
import { useCommandPaletteStore } from './command-palette.store';

const styleStore = useStyleStore();
const isModalOpen = ref(false);
const inputRef = ref();
const resultsRef = ref<HTMLElement>();
const router = useRouter();
const isMac = computed(() => window.navigator.userAgent.toLowerCase().includes('mac'));

const commandPaletteStore = useCommandPaletteStore();
const { searchPrompt, filteredSearchResult } = storeToRefs(commandPaletteStore);

const { t } = useI18n();

const keys = useMagicKeys({
  passive: false,
  onEventFired(e) {
    if (e.ctrlKey && e.key === 'k' && e.type === 'keydown') {
      e.preventDefault();
    }

    if (e.metaKey && e.key === 'k' && e.type === 'keydown') {
      e.preventDefault();
    }
  },
});

whenever(isModalOpen, () => nextTick(() => setTimeout(() => inputRef.value?.focus(), 100)));

whenever(keys.ctrl_k, open);
whenever(keys.meta_k, open);
whenever(keys.escape, close);

function open() {
  return isModalOpen.value = true;
}

function close() {
  isModalOpen.value = false;
  searchPrompt.value = '';
}

const selectedOptionIndex = ref(-1);

function handleKeydown(event: KeyboardEvent) {
  const { key } = event;
  const isEnterPressed = key === 'Enter';
  const isArrowUpOrDown = ['ArrowUp', 'ArrowDown'].includes(key);
  const isArrowDown = key === 'ArrowDown';

  if (isArrowUpOrDown) {
    const increment = isArrowDown ? 1 : -1;
    const maxIndex = Math.max(_.chain(filteredSearchResult.value).values().flatten().size().value() - 1, 0);

    selectedOptionIndex.value = Math.min(Math.max(selectedOptionIndex.value + increment, 0), maxIndex);
    nextTick(() => resultsRef.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }));

    return;
  }

  if (isEnterPressed && selectedOptionIndex.value >= 0) {
    const option = _.chain(filteredSearchResult.value)
      .values()
      .flatten()
      .nth(selectedOptionIndex.value)
      .value();

    if (option) {
      activateOption(option);
    }
  }
}

function getOptionIndex(option: PaletteOption) {
  return _.chain(filteredSearchResult.value)
    .values()
    .flatten()
    .findIndex(o => o === option)
    .value();
}

function activateOption(option: PaletteOption) {
  const { closeOnSelect } = option;

  if (option.action) {
    option.action();

    if (closeOnSelect) {
      close();
    }

    return;
  }

  const closeAfterNavigation = closeOnSelect || _.isUndefined(closeOnSelect);

  if (option.to) {
    router.push(option.to);

    if (closeAfterNavigation) {
      close();
    }
    return;
  }

  if (option.href) {
    window.open(option.href, '_blank');

    if (closeAfterNavigation) {
      close();
    }
  }
}
</script>

<template>
  <div flex-1 class="palette-root">
    <button
      v-if="!styleStore.isSmallScreen"
      type="button"
      class="palette-btn kt-field"
      :aria-label="t('commandPalette.searchAriaLabel')"
      @click="isModalOpen = true"
    >
      <span class="palette-word" flex items-center gap-3>
        <kt-icon name="search" />
        {{ $t('search.label') }}
      </span>
      <span class="palette-key">{{ isMac ? 'Cmd' : 'Ctrl' }}&nbsp;+&nbsp;K</span>
    </button>

    <c-button v-else class="search-icon-trigger keep-circle kt-cut-quad kt-quad-2" circle variant="faced" :aria-label="t('commandPalette.searchAriaLabel')" @click="isModalOpen = true">
      <kt-icon name="search" />
    </c-button>

    <c-modal v-model:open="isModalOpen" class="palette-modal" important:max-w-650px important:pa-0 @keydown="handleKeydown">
      <div class="palette-card kt-card">
        <c-input-text ref="inputRef" v-model:value="searchPrompt" raw-text :placeholder="t('commandPalette.searchPlaceholder')" autofocus clearable />

        <div ref="resultsRef" class="palette-results">
          <section v-for="(options, category) in filteredSearchResult" :key="category">
            <div class="palette-category">
              <span class="kt-heading">{{ category }}</span>
            </div>
            <command-palette-option v-for="option in options" :key="option.name" :option="option" :selected="selectedOptionIndex === getOptionIndex(option)" @activated="activateOption" />
          </section>
          <p v-if="searchPrompt.trim() && _.isEmpty(filteredSearchResult)" class="palette-none" role="status">
            {{ t('ui.select.noResults') }}
          </p>
        </div>

        <div class="palette-keys" aria-hidden="true">
          <span class="palette-key">↑</span>
          <span class="palette-key">↓</span>
          <span class="palette-key">Enter</span>
          <span class="palette-key palette-key-last">Esc</span>
        </div>
      </div>
    </c-modal>
  </div>
</template>

<style scoped lang="less">
/* Search trigger: bare icon, family drop shadow, no chrome */
/* Root centers its child vertically; without this the icon-mode button
   pins to the top of the stretched wrapper instead of the row centerline */
.palette-root {
  display: flex;
  align-items: center;
}

/* One solid card like the tools', with the results scrolling inside it */
.palette-card {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 104px);
  max-height: calc(100dvh - 104px);
  padding: 18px 16px 14px;
}

.palette-card .c-input-text {
  flex: none;
  font-size: 18px;

  ::v-deep(.input-wrapper) {
      padding: 4px 8px 4px 18px;
      padding-inline: 18px 8px;
  }
}

.palette-results {
  flex: 0 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.palette-category {
  padding: 16px 12px 8px;
  font-size: 13px;
  line-height: 1.3;
}

.palette-none {
  margin: 0;
  padding: 26px 12px 16px;
  text-align: center;
  opacity: 0.75;
}

.palette-keys {
  display: flex;
  flex: none;
  gap: 6px;
  padding: 12px 2px 0;
}

.palette-key-last {
  margin-inline-start: auto;
}

/* A phone has no such keys */
@media (hover: none), (max-width: 640px) {
  .palette-keys { display: none; }
}

.c-modal--overlay {
  align-items: flex-start !important;
  padding-top: 80px;
}
</style>

<style lang="less">
/* The search field in the top bar */
.palette-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  width: 100%;
  height: 34px;
  padding: 0 8px 0 13px;
  padding-inline: 13px 8px;
  color: rgba(255, 255, 255, 0.82);
  font-family: inherit;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
}
html:not(.dark) .palette-btn {
  color: rgba(0, 0, 0, 0.82);
}
/* The word is paler, its icon isn't */
.palette-word {
  color: color-mix(in srgb, currentcolor 65%, transparent);
}

/* A key is a small piece of paper. It can't be clicked. */
.palette-key {
  flex: none;
  padding: 4px 7px;
  background: color-mix(in srgb, #fff 18%, var(--kt-bg));
  color: #fff;
  font-size: 12px;
  line-height: 1.15;
  clip-path: polygon(0 2PX, calc(100% - 1PX) 0, 100% calc(100% - 1PX), 2PX 100%);
}
.palette-key:nth-child(2n) {
  clip-path: polygon(2PX 0, 100% 1PX, calc(100% - 2PX) 100%, 0 calc(100% - 1PX));
}
html:not(.dark) .palette-key {
  background: color-mix(in srgb, #000 14%, var(--kt-bg));
  color: #24231c;
}

/* The card inside is clipped, so its shadow is on this box, and so are the pane's two edges, which follow the cut */
.palette-modal.c-modal--container {
  background: none;
  filter: drop-shadow(-1PX -1PX 0 var(--kt-pane-edge-light)) drop-shadow(1PX 1PX 0 var(--kt-edge-dark)) drop-shadow(0 6px 14px rgba(0, 0, 0, 0.45));
}
</style>
