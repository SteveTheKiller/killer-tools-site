<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';

// A tab strip on a pane, one slot per tab. The open tab is in the address (#id).
// Every panel stays in the page, so a link to any section inside one can open its tab.
const props = defineProps<{
  label: string
  tabs: { id: string, label: string }[]
  // The tab for an address that names none. Otherwise it is the first.
  initial?: string
}>();
const route = useRoute();
const router = useRouter();
const firstTab = () => props.initial ?? props.tabs[0].id;
const activeTab = ref(firstTab());
const stage = ref<HTMLElement>();
const strip = ref<HTMLElement>();
const twoRows = ref(false);
const activeAt = computed(() => props.tabs.findIndex(({ id }) => id === activeTab.value));

async function openFromHash() {
  const id = route.hash.slice(1);
  const target = id ? stage.value?.querySelector<HTMLElement>(`#${CSS.escape(id)}`) : null;
  const panel = target?.closest<HTMLElement>('[role="tabpanel"]');
  activeTab.value = panel?.id ?? firstTab();
  await nextTick();
  if (target && target !== panel) {
    target.scrollIntoView({ block: 'start' });
  }
}

function selectTab(id: string) {
  activeTab.value = id;
  router.replace({ query: route.query, hash: `#${id}` });
}

function onTabKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  const at = activeAt.value;
  const step = strip.value && getComputedStyle(strip.value).direction === 'rtl' ? -1 : 1;
  const target = { ArrowRight: at + step, ArrowLeft: at - step, Home: 0, End: props.tabs.length - 1 }[event.key];
  if (target === undefined) {
    return;
  }
  event.preventDefault();
  const { id } = props.tabs[(target + props.tabs.length) % props.tabs.length];
  selectTab(id);
  strip.value?.querySelector<HTMLElement>(`#tab-${id}`)?.focus();
}

// Tabs that don't fit side by side take two rows of two. The open tab's row is always the one on the pane.
function fitTabs() {
  const el = strip.value;
  if (!el) {
    return;
  }
  // The tabs only have their full width in one row, so they are measured that way.
  el.classList.remove('two-rows');
  const wide = [...el.children].reduce((sum, tab) => sum + (tab as HTMLElement).offsetWidth, 0);
  const fits = wide <= el.clientWidth;
  el.classList.toggle('two-rows', !fits);
  twoRows.value = !fits;
}

const inUpperRow = (at: number) => twoRows.value && Math.floor(at / 2) !== Math.floor(activeAt.value / 2);

useResizeObserver(strip, fitTabs);
// Another language changes the width of the tabs, but not the width of the strip.
watch(() => props.tabs, fitTabs, { flush: 'post' });
watch(() => route.hash, openFromHash);
onMounted(() => {
  fitTabs();
  document.fonts?.ready.then(fitTabs);
  openFromHash();
});
</script>

<template>
  <div class="page-tabbed">
    <div ref="strip" class="page-tabs" :class="{ 'two-rows': twoRows }" role="tablist" :aria-label="label" @keydown="onTabKeydown">
      <button
        v-for="(tab, at) in tabs" :id="`tab-${tab.id}`" :key="tab.id" type="button" class="page-tab" :class="{ upper: inUpperRow(at) }" role="tab"
        :aria-controls="tab.id" :aria-selected="activeTab === tab.id" :tabindex="activeTab === tab.id ? 0 : -1" @click="selectTab(tab.id)"
      >
        {{ tab.label }}
      </button>
    </div>
    <div ref="stage" class="page-stage" :class="{ 'start-on': twoRows ? activeAt % 2 === 0 : activeAt === 0, 'end-on': twoRows && activeAt % 2 === 1 }">
      <div v-for="tab in tabs" v-show="activeTab === tab.id" :id="tab.id" :key="tab.id" role="tabpanel" :aria-labelledby="`tab-${tab.id}`">
        <slot :name="tab.id" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Tabs match the apps and their sites (landing-tabs.css): the open tab and the pane are one surface. */
.page-tabbed { --tab-line: color-mix(in srgb, var(--kt-text, #fff) 26%, var(--kt-modal, #0a0a0a)); }
html:not(.dark) .page-tabbed { --tab-line: color-mix(in srgb, var(--kt-text, #111) 26%, var(--kt-modal, #fff)); }
.page-tabs { position: relative; z-index: 2; display: flex; margin-bottom: -1px; }
.page-tabs.two-rows { display: grid; grid-template-columns: repeat(2, auto); }
.two-rows .page-tab { order: 1; padding-inline: 8px; white-space: normal; word-break: keep-all; }
.two-rows .page-tab.upper { order: 0; }
.page-tab { position: relative; flex: 0 0 auto; padding: 9px 16px 11px; border: 1px solid transparent; border-bottom: 0; border-radius: 6px 6px 0 0; background: transparent; color: var(--kt-rail-text, #9a9a9a); font: inherit; font-size: 13px; white-space: nowrap; cursor: pointer; }
.page-tab:hover { color: var(--kt-text, #fff); }
html:not(.dark) .page-tab:hover { color: var(--kt-text, #111); }
.page-tab[aria-selected='true'] {
  z-index: 3;
  border-color: var(--tab-line);
  color: var(--kt-text, #fff);
  background:
    linear-gradient(90deg, transparent, var(--kt-accent) 30%, var(--kt-accent) 70%, transparent) 12px calc(100% - 3px) / calc(100% - 24px) 2px no-repeat scroll,
    var(--kt-grain-img, url('/grain-a12.png')) 0 0 / 256px 256px repeat fixed,
    var(--kt-modal, #0a0a0a);
}
html:not(.dark) .page-tab[aria-selected='true'] { color: var(--kt-text, #111); }
.page-tab:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: -3px; }
.page-tab[aria-selected='true']::before, .page-tab[aria-selected='true']::after { content: ''; position: absolute; bottom: 0; width: 7px; height: 7px; }
.page-tab[aria-selected='true']::after { right: -7px; background: radial-gradient(circle at 100% 0, transparent 6px, var(--tab-line) 6px, var(--tab-line) 7px, var(--kt-modal, #0a0a0a) 7px); }
.page-tab[aria-selected='true']::before { left: -7px; background: radial-gradient(circle at 0 0, transparent 6px, var(--tab-line) 6px, var(--tab-line) 7px, var(--kt-modal, #0a0a0a) 7px); }
.page-tab:first-child:dir(ltr)::before, .page-tab:first-child:dir(rtl)::after,
.two-rows .page-tab:nth-child(odd):dir(ltr)::before, .two-rows .page-tab:nth-child(odd):dir(rtl)::after,
.two-rows .page-tab:nth-child(even):dir(ltr)::after, .two-rows .page-tab:nth-child(even):dir(rtl)::before { content: none !important; }
.page-stage { padding: 0 22px; border: 1px solid var(--tab-line); border-radius: 6px; background: var(--kt-grain-img, url('/grain-a12.png')) 0 0 / 256px 256px repeat fixed, var(--kt-modal, #0a0a0a); }
.page-stage.start-on { border-start-start-radius: 0; }
.page-stage.end-on { border-start-end-radius: 0; }
.page-stage [role='tabpanel']:deep(> * + *) { border-top: 1px solid var(--kt-chrome-border, #1f1f1f); }
.page-stage :deep([id]) { scroll-margin-top: 12px; }

@media (max-width: 720px) {
  .page-stage { padding: 0 16px; }
}
</style>
