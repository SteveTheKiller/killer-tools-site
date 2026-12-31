<script setup lang="ts">
import type { OGSchemaType, OGSchemaTypeElementSelect } from './OGSchemaType.type';
import KtSelect from '@/components/KtSelect.vue';
import { useCopy } from '@/composable/copy';
import { generateMetaTags } from './meta-tag-generator.service';
import { image, ogSchemas, twitter, website } from './og-schemas';

const { t } = useI18n();

const metadata = ref<{ type: string, [k: string]: any }>({
  'type': 'website',
  'twitter:card': 'summary_large_image',
});

watch(
  () => ref(metadata.value.type),
  (_ignored, prevSection) => {
    const section = ogSchemas[prevSection.value];
    if (!section) {
      return;
    }
    section.elements.forEach(({ key }) => {
      metadata.value[key] = '';
    });
  },
);

const sections = computed(() => {
  const secs: OGSchemaType[] = [website, image, twitter];
  const additionalSchema = ogSchemas[metadata.value.type];
  if (additionalSchema) {
    secs.push(additionalSchema);
  }
  return secs;
});

const metaTags = computed(() => generateMetaTags(metadata.value));

const { copy, isJustCopied: copied } = useCopy({ source: metaTags, text: t('tools.meta-tag-generator.ui.copiedSuccess') });

// ── HTML syntax highlighter ──
function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function highlightHtml(code: string): string {
  const escaped = escapeHtml(code);
  return escaped
    .replace(/(&lt;!--.*?--&gt;)/g, '<span class="hl-comment">$1</span>')
    .replace(/\b(property|name|content|value|rel|href)(?==)/g, '<span class="hl-attr">$1</span>')
    .replace(/(&quot;[^&]*&quot;)/g, '<span class="hl-value">$1</span>')
    .replace(/(&lt;\/?meta\b|\/&gt;)/g, '<span class="hl-tag">$1</span>');
}

const highlightedOutput = computed(() => highlightHtml(metaTags.value));
</script>

<template>
  <!-- single element root: multi-root pages break the route <transition> -->
  <div style="display: contents">
    <!-- Left: form panel -->
    <div class="mg-form-wrap">
      <div
        v-for="{ name, elements } of sections"
        :key="name"
        class="mg-section kt-terminal"
      >
        <div class="kt-terminal-bar">
          <span class="kt-terminal-bar-title">{{ name.toUpperCase() }}</span>
        </div>

        <div class="mg-fields">
          <div
            v-for="{ key, type, label, placeholder, ...element } of elements"
            :key="key"
            class="mg-row"
          >
            <span class="mg-field-label">{{ label }}</span>

            <!-- Text input -->
            <input
              v-if="type === 'input' || type === 'input-multiple'"
              v-model="metadata[key]"
              class="mg-input kt-field"
              :placeholder="placeholder"
              spellcheck="false"
            >

            <!-- Select / dropdown -->
            <KtSelect
              v-else-if="type === 'select'"
              v-model:value="metadata[key]"
              :options="(element as OGSchemaTypeElementSelect).options as any"
              :placeholder="placeholder"
              :label="label"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Right: output panel -->
    <div class="mg-output-wrap kt-terminal">
      <div class="kt-terminal-bar mg-output-bar">
        <span class="kt-terminal-bar-title">{{ t('tools.meta-tag-generator.ui.outputTitle') }}</span>
        <button type="button" class="mg-copy-btn kt-cut kt-cut-gray" @click="copy()">
          <template v-if="copied">
            <kt-icon name="check" />
            {{ t('tools.meta-tag-generator.ui.copiedLabel').replace(/^✓\s*/, '') }}
          </template>
          <template v-else>
            <kt-icon name="copy" />
            {{ t('tools.meta-tag-generator.ui.copyButton') }}
          </template>
        </button>
      </div>
      <div class="mg-code-panel">
        <!-- eslint-disable-next-line vue/no-v-html -->
        <pre class="mg-pre" v-html="highlightedOutput" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ── Wrapper sizing ── */
.mg-form-wrap {
  flex: 1 1 480px;
  max-width: 700px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.mg-output-wrap {
  flex: 1 1 380px;
  max-width: 640px;
  display: flex;
  flex-direction: column;
  align-self: start;
}

/* ── Section ── */
.mg-section {
  display: flex;
  flex-direction: column;
}

/* ── Fields ── */
.mg-fields {
  overflow: hidden;
}

.mg-row {
  display: grid;
  grid-template-columns: 140px 1fr;
  align-items: stretch;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.08);
}

.mg-row:last-child {
  border-bottom: none;
}

.mg-field-label {
  display: flex;
  align-items: center;
  padding: 0 10px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.74rem;
  color: rgba(255, 255, 255, 0.45);
  background: rgba(255, 255, 255, 0.02);
  border-right: 1px solid rgba(var(--kt-accent-rgb), 0.1);
  white-space: nowrap;
}

/* ── Text input ── */
.mg-input {
  padding: 7px 9px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.85);
  width: 100%;
  box-sizing: border-box;
}

.mg-input::placeholder {
  color: rgba(255, 255, 255, 0.45);
}

/* ── Output panel ── */
.mg-output-bar {
  justify-content: space-between;
}

.mg-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  font-size: 0.67rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.mg-code-panel {
  padding: 14px 16px;
  overflow: auto;
}

.mg-pre {
  margin: 0;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.78rem;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.7);
  white-space: pre-wrap;
  word-break: break-all;
}

/* ── Syntax highlighting ── */
:deep(.hl-comment) {
  color: rgba(255, 255, 255, 0.3);
  font-style: italic;
}

:deep(.hl-tag) {
  color: rgba(255, 255, 255, 0.6);
}

:deep(.hl-attr) {
  color: #e0a040;
}

:deep(.hl-value) {
  color: var(--kt-accent);
}

/* ── Light mode ── */
html:not(.dark) .mg-row { border-bottom-color: rgba(0, 0, 0, 0.08); }

html:not(.dark) .mg-field-label {
  color: rgba(0, 0, 0, 0.55);
  background: rgba(0, 0, 0, 0.04);
  border-right-color: rgba(0, 0, 0, 0.08);
}

html:not(.dark) .mg-pre { color: rgba(0, 0, 0, 0.75); }
</style>
