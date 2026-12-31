<script setup lang="ts">
// The card of one entry in a lookup tool. Its code or number stands on a marker stroke, and a click copies it.
// An entry with a long name instead of a code has the name there.
const props = defineProps<{ code?: string | number, name?: string, tip?: string }>();
defineSlots<{ default: () => any, tags?: () => any }>();

const { t } = useI18n();
const copied = ref(false);
let timer = 0;

function copyCode() {
  navigator.clipboard.writeText(String(props.code));
  copied.value = true;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    copied.value = false;
  }, 1500);
}
</script>

<template>
  <div class="kt-card lookup-card">
    <div class="lookup-head" :class="{ 'lookup-head-named': code === undefined }">
      <h3 v-if="code !== undefined" class="lookup-code kt-heading">
        <button type="button" class="kt-copy-heading" :title="copied ? t('components.inputCopyable.copied') : tip" @click="copyCode">
          {{ code }}
        </button>
      </h3>
      <div v-else class="lookup-what">
        {{ name }}
      </div>
      <span v-if="copied" class="lookup-copied" role="status"><kt-icon name="check" /> {{ t('components.inputCopyable.copied') }}</span>
      <div v-else-if="$slots.tags" class="lookup-tags">
        <slot name="tags" />
      </div>
    </div>
    <div class="lookup-body">
      <slot />
    </div>
  </div>
</template>

<style>
.lookup-section { margin-bottom: 32px; }

/* The name of a group, on a stroke like the other headings (kt-terminal.css) */
.lookup-category-header {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  color: var(--kt-accent);
  text-transform: uppercase;
}

/* Each card keeps its own height, and the columns fill up one after the other */
.lookup-grid {
  columns: var(--lookup-column, 270px) auto;
  column-gap: 8px;
}
.lookup-grid > * {
  break-inside: avoid;
  margin-bottom: 8px;
}

.lookup-card {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  color: rgba(255, 255, 255, 0.88);
}
html:not(.dark) .lookup-card { color: rgba(0, 0, 0, 0.8); }

.lookup-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 28px;
  padding: 14px 16px 0;
}

/* Beside a name in two lines the piece stays at the first */
.lookup-head-named { align-items: flex-start; }

/* The code, with room for its stroke at both sides */
.lookup-code {
  margin: 0 10px 0 4px;
  font-family: var(--kt-font-card-title);
  font-size: 1.3rem;
  font-weight: normal;
  letter-spacing: 0.5px;
  line-height: 1.25;
}
.lookup-code button {
  padding: 0;
  background: none;
  border: 0;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  cursor: pointer;
}
.lookup-code button:focus-visible { outline: 2PX solid; outline-offset: 1PX; }

.lookup-copied {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.82rem;
}
.lookup-tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
}

.lookup-body {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 11px 16px 16px;
  font-size: 0.85rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.lookup-what {
  min-width: 0;
  color: var(--kt-heading, var(--kt-accent));
  font-size: 0.97rem;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
html:not(.dark) .lookup-what { color: rgba(0, 0, 0, 0.88); }

/* A path, a category or the same number written another way */
.lookup-small {
  font-size: 0.78rem;
  opacity: 0.85;
}

.lookup-line {
  padding-top: 7px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
html:not(.dark) .lookup-line { border-top-color: rgba(0, 0, 0, 0.12); }

/* What something is, and beside it its value */
.lookup-pair {
  display: grid;
  grid-template-columns: var(--lookup-first, 60px) minmax(0, 1fr);
  gap: 8px;
}
html.dark .lookup-pair > :first-child { opacity: 0.85; }

/* What to do, or what is recommended. Green whatever the theme's color is, because small red writing is hard to read */
.lookup-good { color: #4ade80; }
html:not(.dark) .lookup-good { color: #0f5627; }
</style>
