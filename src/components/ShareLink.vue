<script setup lang="ts">
// Copies a link to what the open tool shows. A phone opens its own sheet for sharing instead.
import { shared } from '@/composable/shareLink';
import { searchLink } from '@/utils/searchPath';
import { withoutSlash } from '@/utils/without-slash';

/** Without a title it's the page's own one */
const props = defineProps<{ title?: string }>();

const route = useRoute();
const { t } = useI18n();
const copied = ref(false);
let timer = 0;

const query = computed(() => shared.value?.query.value ?? {});
const isShown = computed(() => Object.keys(query.value).length > 0);

async function share() {
  // The site's own address, because the Android app has another one
  const url = `https://killertools.net${searchLink(withoutSlash(route.path), query.value)}`;
  if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: props.title ?? document.title, url });
      return;
    }
    catch (problem) {
      if ((problem as Error).name === 'AbortError') {
        return;
      }
    }
  }
  await navigator.clipboard.writeText(url);
  copied.value = true;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    copied.value = false;
  }, 2000);
}
</script>

<template>
  <button v-if="isShown" type="button" class="share-link kt-cut kt-cut-gray" :class="{ 'is-copied': copied }" :aria-label="copied ? t('components.shareLink.copied') : t('components.shareLink.copy')" data-test-id="share-link" @click="share">
    <!-- Both are always there, so that the button keeps its width -->
    <span class="share-link-words" aria-hidden="true"><kt-icon name="link" /><span>{{ t('components.shareLink.copy') }}</span></span>
    <span class="share-link-words" aria-hidden="true"><kt-icon name="check" /><span>{{ t('components.shareLink.copied') }}</span></span>
  </button>
  <span class="share-link-said" role="status">{{ copied ? t('components.shareLink.copied') : '' }}</span>
</template>

<style scoped>
.share-link {
  display: inline-grid;
  place-items: center;
  height: 34px;
  padding: 0 12px;
  font-family: var(--kt-font-menu);
  font-size: 0.95rem;
}
.share-link-words {
  grid-area: 1 / 1;
  display: flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
}
.share-link-words:last-child,
.is-copied .share-link-words:first-child { visibility: hidden; }
.is-copied .share-link-words:last-child { visibility: visible; }

.share-link-said {
  position: absolute;
  width: 1PX;
  height: 1PX;
  overflow: hidden;
  clip-path: inset(50%);
}

/* Beside the name of the tool there's only room for the icon */
@media (max-width: 765px) {
  .share-link { width: 42px; height: 42px; padding: 0; }
  .share-link-words > span { display: none; }
}
</style>
