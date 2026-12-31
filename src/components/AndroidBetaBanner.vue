<script setup lang="ts">
import { useRoute } from 'vue-router';
import { picture } from '@/utils/px';

const route = useRoute();
const { t } = useI18n();

// The Capacitor WebView injects a global bridge object; the banner is for the
// website only - inside the Android app itself it would be pointless nagging.
const isNativeApp = typeof window !== 'undefined' && 'Capacitor' in window;

const dismissed = useStorage('kt-android-beta-banner-dismissed', false);

// Hidden in the app, after dismissal, and on the page it links to.
const visible = computed(() => !isNativeApp && !dismissed.value && route.name !== 'android');
</script>

<template>
  <div v-if="visible" class="beta-banner" role="complementary" :aria-label="t('components.androidBetaBanner.announcement')">
    <div class="beta-card kt-card">
      <RouterLink class="beta-body" to="/android" @click="dismissed = true">
        <img class="beta-icon" v-bind="picture('/android-chrome-192x192.png', 38)" alt="">
        <span class="beta-text">
          <strong class="beta-title killer-font">{{ t('components.androidBetaBanner.title') }}</strong>
          <span class="beta-sub">{{ t('components.androidBetaBanner.subtitle') }}</span>
        </span>
      </RouterLink>
      <button class="beta-close kt-cut kt-cut-bare kt-cut-icon kt-cut-inside kt-cut-close" type="button" :aria-label="t('components.androidBetaBanner.dismiss')" @click="dismissed = true">
        <CloseMark />
      </button>
    </div>
  </div>
</template>

<style scoped>
.killer-font {
  font-family: var(--kt-font-card-title);
  font-weight: normal;
  letter-spacing: 0.5px;
}

/* Family grunge surface, floated bottom-right like a quiet toast */
.beta-banner {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 900;
  /* The card is clipped, so its shadow is on the box around it */
  filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.45));
}

.beta-card {
  display: flex;
  align-items: stretch;
}

.beta-body {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 6px 12px 14px;
  text-decoration: none;
  transition: background 0.15s;
}

.beta-body:hover {
  background: color-mix(in srgb, var(--kt-accent) 10%, transparent);
}

.beta-icon {
  width: 38px;
  height: 38px;
  object-fit: contain;
  flex-shrink: 0;
}

.beta-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-family: var(--kt-font-ui);
}

.beta-title {
  font-size: 14px;
  color: var(--kt-accent);
  text-shadow: 0 2px 5px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.5);
}

.beta-sub {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.72);
}

.beta-close {
  display: grid;
  place-items: center;
  align-self: flex-start;
  width: 28px;
  height: 28px;
  margin: 7px 8px 0;
  padding: 0;
  font-size: 17px;
}

@media (max-width: 640px) {
  .beta-banner {
    left: 12px;
    right: 12px;
    bottom: 12px;
  }
  .beta-body { flex: 1; min-width: 0; }
}

/* Light mode: surface adapts through the theme vars, text flips */
html:not(.dark) .beta-sub { color: rgba(0, 0, 0, 0.6); }
html:not(.dark) .beta-title { text-shadow: none; }
</style>
