<script setup lang="ts" generic="V">
// The site's one dropdown: a cut field with the list hanging from it (.kt-field and .kt-list in kt-cut-paper.css).
// The list goes to <body>, so no panel can clip it, and it grows with its longest row.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { px } from '@/utils/px';

interface KtOption { label: string, value: V, disabled?: boolean }
interface KtGroup { type: 'group', label: string, key?: string, children: KtOption[] }

const props = defineProps<{
  options: (KtOption | KtGroup)[]
  value?: V | null
  /** What the field says while nothing is picked */
  placeholder?: string
  /** The field's name for screen readers, where no visible label belongs to it */
  label?: string
  /** A search box on top of the list */
  searchable?: boolean
  /** A cross in the field that emits clear, while something is picked */
  clearable?: boolean
  /** The mouse wheel over the closed field picks the next or the previous row */
  wheel?: boolean
}>();

const emit = defineEmits<{ (e: 'update:value', v: V): void, (e: 'clear'): void }>();

const { t } = useI18n();
const id = useId();
const open = ref(false);
const query = ref('');
const at = ref(-1);
const root = ref<HTMLElement>();
const field = ref<HTMLButtonElement>();
const list = ref<HTMLElement>();
const search = ref<HTMLInputElement>();

const isGroup = (item: KtOption | KtGroup): item is KtGroup => 'type' in item && item.type === 'group';

const all = computed(() => props.options.flatMap(item => (isGroup(item) ? item.children : [item])));
const picked = computed(() => all.value.find(option => option.value === props.value));

const said = computed(() => picked.value?.label ?? props.placeholder ?? t('ui.select.defaultPlaceholder'));
const name = computed(() => (props.label && props.label !== said.value ? `${props.label}: ${said.value}` : said.value));

/** What the list shows, in order: the names of the groups and the rows that match the search. */
const shown = computed(() => {
  const words = query.value.trim().toLowerCase();
  const matches = (option: KtOption) => !words || option.label.toLowerCase().includes(words);
  return props.options.flatMap((item): { group?: string, option?: KtOption }[] => {
    if (!isGroup(item)) {
      return matches(item) ? [{ option: item }] : [];
    }
    const rows = item.children.filter(matches).map(option => ({ option }));
    return rows.length ? [{ group: item.label }, ...rows] : [];
  });
});

const canPick = (i: number) => !!shown.value[i]?.option && !shown.value[i].option!.disabled;

function next(from: number, by: 1 | -1) {
  for (let i = from + by; i >= 0 && i < shown.value.length; i += by) {
    if (canPick(i)) {
      return i;
    }
  }
  return from;
}

function close(backToField = false) {
  if (backToField) {
    field.value?.focus({ preventScroll: true });
  }
  open.value = false;
}

function choose(option: KtOption) {
  if (option.value !== props.value) {
    emit('update:value', option.value);
  }
  close(true);
}

/** Picks the next or the previous row without opening the list. */
function step(by: 1 | -1) {
  const rows = all.value.filter(option => !option.disabled);
  const now = rows.findIndex(option => option.value === props.value);
  const option = rows[now === -1 ? 0 : now + by];
  if (option) {
    emit('update:value', option.value);
  }
}

const place = ref<Record<string, string>>({});

function reposition() {
  if (!field.value) {
    return;
  }
  const r = field.value.getBoundingClientRect();
  const edge = px(8, 'gap');
  const width = document.documentElement.clientWidth;
  const below = window.innerHeight - r.bottom - edge;
  const up = below < px(180) && r.top > below;
  const wide = Math.max(r.width, list.value?.offsetWidth ?? 0);
  const left = document.documentElement.dir === 'rtl' ? r.right - wide : r.left;
  // The list lies over the field's own edge, which is not quite straight
  place.value = {
    left: `${Math.max(edge, Math.min(left, width - edge - wide))}px`,
    minWidth: `${r.width}px`,
    maxWidth: `${width - 2 * edge}px`,
    maxHeight: `${Math.max(px(140), Math.min(px(300), up ? r.top - edge : below))}px`,
    ...(up ? { bottom: `${window.innerHeight - r.top - 2}px` } : { top: `${r.bottom - 2}px` }),
  };
}

const intoView = () => list.value?.querySelector('.kt-list-row-at')?.scrollIntoView?.({ block: 'nearest' });

async function show() {
  query.value = '';
  // Safari leaves the focus where it was when a button is clicked
  field.value?.focus({ preventScroll: true });
  open.value = true;
  at.value = shown.value.findIndex(row => row.option && row.option === picked.value);
  reposition();
  await nextTick();
  reposition();
  search.value?.focus({ preventScroll: true });
  await nextTick();
  intoView();
}

watch(query, words => words && (at.value = next(-1, 1)));

watch(open, (isOpen) => {
  if (isOpen) {
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
  }
  else {
    window.removeEventListener('scroll', reposition, true);
    window.removeEventListener('resize', reposition);
  }
});

function onWheel(e: WheelEvent) {
  if (props.wheel && !open.value) {
    e.preventDefault();
    step(e.deltaY > 0 ? 1 : -1);
  }
}

function go(to: number) {
  at.value = to;
  nextTick(intoView);
}

function onArrow(by: 1 | -1, alt: boolean) {
  if (!open.value) {
    alt ? show() : step(by);
  }
  else if (alt) {
    close(true);
  }
  else {
    go(next(at.value, by));
  }
}

function onKey(e: KeyboardEvent) {
  const typing = !!search.value && e.target === search.value;
  if (e.key === 'Tab') {
    // From the search box the next stop is the one after the field
    open.value && close(typing);
    return;
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    onArrow(e.key === 'ArrowDown' ? 1 : -1, e.altKey);
  }
  else if (e.key === 'Enter' || (e.key === ' ' && !typing)) {
    if (!open.value) {
      show();
    }
    else if (canPick(at.value)) {
      choose(shown.value[at.value].option!);
    }
  }
  else if (open.value && e.key === 'Escape') {
    e.stopPropagation();
    close(true);
  }
  else if (open.value && !typing && e.key === 'Home') {
    go(next(-1, 1));
  }
  else if (open.value && !typing && e.key === 'End') {
    go(next(shown.value.length, -1));
  }
  else {
    return;
  }
  e.preventDefault();
}

function onPointer(e: PointerEvent) {
  const target = e.target as Node;
  if (!root.value?.contains(target) && !list.value?.contains(target)) {
    close();
  }
}

/** A press on a row leaves the focus where it is. */
function onPress(e: MouseEvent) {
  if (e.target !== search.value) {
    e.preventDefault();
  }
}

onMounted(() => document.addEventListener('pointerdown', onPointer, true));
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointer, true);
  window.removeEventListener('scroll', reposition, true);
  window.removeEventListener('resize', reposition);
});
</script>

<template>
  <div ref="root" class="kt-select" @wheel="onWheel">
    <button
      ref="field"
      type="button"
      class="kt-select-field kt-field"
      role="combobox"
      :aria-label="name"
      :aria-expanded="open"
      :aria-controls="open ? id : undefined"
      :aria-activedescendant="open && !searchable && at >= 0 ? `${id}-${at}` : undefined"
      aria-haspopup="listbox"
      @click="open ? close() : show()"
      @keydown="onKey"
    >
      <slot name="prefix" />
      <span class="kt-select-value" :class="{ 'kt-select-none': !picked }">{{ said }}</span>
      <icon-mdi-chevron-down class="kt-select-chevron" :class="{ 'kt-select-chevron-open': open, 'kt-select-chevron-away': clearable && picked }" aria-hidden="true" />
    </button>
    <button
      v-if="clearable && picked"
      type="button"
      class="kt-select-clear kt-cut kt-cut-bare kt-cut-icon kt-cut-inside"
      :aria-label="t('tools.hmac-generator.ui.clear')"
      @click="emit('clear'); close(true)"
    >
      <icon-mdi-close aria-hidden="true" />
    </button>
    <Teleport to="body">
      <div v-if="open" ref="list" class="kt-select-list kt-list" :style="place" @mousedown="onPress">
        <div v-if="searchable" class="kt-select-search">
          <input
            ref="search"
            v-model="query"
            class="kt-field"
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            :aria-controls="id"
            :aria-activedescendant="at >= 0 ? `${id}-${at}` : undefined"
            :aria-label="t('ui.select.searchPlaceholder')"
            :placeholder="t('ui.select.searchPlaceholder')"
            autocomplete="off"
            spellcheck="false"
            @keydown="onKey"
          >
        </div>
        <div :id="id" role="listbox" :aria-label="label">
          <template v-for="(row, i) in shown" :key="i">
            <div v-if="row.group !== undefined" class="kt-select-group" role="presentation">
              {{ row.group }}
            </div>
            <button
              v-else
              :id="`${id}-${i}`"
              type="button"
              tabindex="-1"
              class="kt-select-row kt-list-row"
              :class="{ 'kt-list-row-at': i === at }"
              role="option"
              :aria-selected="row.option!.value === value"
              :disabled="row.option!.disabled"
              @click="choose(row.option!)"
            >
              {{ row.option!.label }}
            </button>
          </template>
        </div>
        <div v-if="!shown.length" class="kt-select-group">
          {{ t('ui.select.noResults') }}
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style lang="less" scoped>
.kt-select {
  position: relative;
  width: 100%;
}

.kt-select-field {
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  width: 100%;
  padding: 7px 10px 7px 12px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.86rem;
  line-height: 1.4;
  text-align: start;
  color: rgba(255, 255, 255, 0.88);
  cursor: pointer;
}

.kt-select-value {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}

.kt-select-none {
  opacity: 0.65;
}

.kt-select-chevron {
  flex: none;
  font-size: 1.1rem;
  opacity: 0.75;
  transition: transform 0.15s;
}

.kt-select-chevron-open {
  transform: rotate(180deg);
}

.kt-select-chevron-away {
  visibility: hidden;
}

.kt-select-clear.kt-select-clear {
  position: absolute;
  inset-inline-end: 6px;
  top: calc(50% - 11px);
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  padding: 0;
  font-size: 0.9rem;
}

.kt-select-list {
  position: fixed;
  z-index: 100000;
  box-sizing: border-box;
  width: max-content;
  overflow-y: auto;
  overscroll-behavior: contain;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
}

.kt-select-search {
  padding: 4px 6px 6px;

  input {
    box-sizing: border-box;
    width: 100%;
    padding: 6px 8px;
    font: inherit;
    color: rgba(255, 255, 255, 0.88);
  }
}

.kt-select-row {
  display: block;
  box-sizing: border-box;
  width: 100%;
  padding: 6px 14px;
  font: inherit;
  text-align: start;
}

.kt-select-group {
  padding: 8px 14px 4px;
  font-size: 0.9em;
  color: rgba(255, 255, 255, 0.6);
}

html:not(.dark) .kt-select-field {
  color: #24231C;
}

html:not(.dark) .kt-select-group {
  color: rgba(0, 0, 0, 0.65);
}
</style>
