<script setup lang="ts">
import { useShareLink } from '@/composable/shareLink';

const PROXY = 'https://gif-proxy.cst-498.workers.dev';

interface GifResult {
  id: string
  title: string
  previewUrl: string
  fullUrl: string
}

const query = ref('');
const loading = ref(false);
const error = ref('');
const results = ref<GifResult[]>([]);
const copiedId = ref<string | null>(null);
const hoveredId = ref<string | null>(null);
const searched = ref(false);
const { t } = useI18n();

/** Counts the searches, so that a slow answer to an earlier one doesn't replace a later one. */
let latest = 0;

const { push } = useShareLink({ q: query }, { live: [], onArrive: empty => (empty ? clear() : search()) });

function clear() {
  latest++;
  loading.value = searched.value = false;
  error.value = '';
  results.value = [];
}

async function search() {
  const q = query.value.trim();
  if (!q) {
    return;
  }
  push();
  clear();
  const current = latest;
  loading.value = true;
  try {
    const res = await fetch(`${PROXY}?q=${encodeURIComponent(q)}&limit=36`);
    if (!res.ok) {
      throw new Error(t('tools.gif-search.ui.errorStatus', { status: res.status }));
    }
    const data = await res.json();
    if (current !== latest) {
      return;
    }
    results.value = (data.data ?? []).map((r: any) => ({
      id: r.id,
      title: r.title || 'GIF',
      previewUrl: r.images?.fixed_height_small?.url ?? r.images?.fixed_height?.url,
      fullUrl: r.images?.original?.url,
    }));
    searched.value = true;
  }
  catch (e: any) {
    if (current === latest) {
      error.value = e.message ?? t('tools.gif-search.ui.fetchFailed');
    }
  }
  if (current === latest) {
    loading.value = false;
  }
}

async function copyGif(gif: GifResult) {
  await navigator.clipboard.writeText(gif.fullUrl);
  copiedId.value = gif.id;
  setTimeout(() => {
    copiedId.value = null;
  }, 1800);
}
</script>

<template>
  <div class="has-own-share" style="flex: 1 1 900px; max-width: none; margin-top: 0;">
    <div mb-2 flex flex-wrap items-center gap-3>
      <c-input-text
        v-model:value="query"
        :placeholder="t('tools.gif-search.ui.searchPlaceholder')"
        style="flex: 1 1 260px; min-width: 0;"
        raw-text
        autofocus
        @keyup.enter="search"
      >
        <template #prefix>
          <kt-icon name="picture-search" mr-6px />
        </template>
      </c-input-text>

      <button
        type="button"
        class="kt-search-btn kt-cut kt-cut-main"
        :disabled="loading || !query.trim()"
        @click="search"
      >
        <kt-icon v-if="!loading" name="search" />
        {{ loading ? t('tools.gif-search.ui.searching') : t('tools.gif-search.ui.search') }}
      </button>
      <ShareHere />
    </div>

    <SearchTip />

    <div v-if="error" class="kt-alert kt-alert-error" style="margin-bottom: 16px;">
      <button class="kt-alert-close kt-cut kt-cut-bare kt-cut-icon" @click="error = ''">
        ✕
      </button>
      <ErrorText>{{ error }}</ErrorText>
    </div>

    <div v-if="searched && results.length === 0 && !loading" py-10 text-center op-50>
      {{ t('tools.gif-search.ui.noResults', { query }) }}
    </div>

    <div v-if="loading" class="gif-grid has-card-edges">
      <div v-for="n in 12" :key="n" class="gif-shimmer" />
    </div>

    <div v-else-if="results.length > 0" class="gif-grid has-card-edges">
      <div
        v-for="gif in results"
        :key="gif.id"
        class="gif-card kt-card kt-card-button"
        :title="gif.title"
        @mouseenter="hoveredId = gif.id"
        @mouseleave="hoveredId = null"
        @click="copyGif(gif)"
      >
        <img
          :src="hoveredId === gif.id ? gif.fullUrl : gif.previewUrl"
          :alt="gif.title"
          class="gif-img kt-card-fill"
          loading="lazy"
        >
        <div v-if="copiedId === gif.id" class="gif-overlay-copied kt-card-fill">
          <kt-icon name="check" />
          <span>{{ t('tools.gif-search.ui.copied') }}</span>
        </div>
        <div v-else-if="hoveredId === gif.id" class="gif-overlay-hover kt-card-fill">
          <kt-icon name="copy" />
          <span>{{ t('tools.gif-search.ui.copyUrl') }}</span>
        </div>
      </div>
    </div>

    <div v-if="results.length > 0" mt-3 style="font-size: 0.75rem;" op-40>
      {{ t('tools.gif-search.ui.resultsHint', { count: results.length }) }}
    </div>
  </div>
</template>

<style scoped>
.gif-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 10px;
}

/* Two beside each other on every phone */
@media (max-width: 765px) {
  .gif-grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
}

.gif-card {
  aspect-ratio: 1 / 1;
}

.gif-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.gif-overlay-copied,
.gif-overlay-hover {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 0.78rem;
  font-weight: 600;
  pointer-events: none;
}

.gif-overlay-copied {
  background: rgba(0, 0, 0, 0.6);
  color: var(--kt-accent);
}

.gif-overlay-hover {
  background: rgba(0, 0, 0, 0.42);
  color: #fff;
}

.gif-shimmer {
  border-radius: var(--kt-corner);
  aspect-ratio: 1 / 1;
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.04) 25%,
    rgba(255, 255, 255, 0.09) 50%,
    rgba(255, 255, 255, 0.04) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}

@keyframes shimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
</style>
