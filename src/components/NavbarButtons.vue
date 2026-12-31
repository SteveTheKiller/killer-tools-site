<script setup lang="ts">
import { Capacitor } from '@capacitor/core';
import LocaleSelector from '@/modules/i18n/components/locale-selector.vue';

const isNativeApp = Capacitor.isNativePlatform();
const { t } = useI18n();
</script>

<template>
  <div class="navbar-buttons" flex items-center gap-5>
    <LocaleSelector />
    <c-tooltip v-if="!isNativeApp" class="nb-android" :tooltip="t('components.navbarButtons.androidTooltip')" position="bottom">
      <c-button class="keep-circle kt-cut-quad kt-quad-4" circle variant="faced" to="/android" :aria-label="t('components.navbarButtons.androidAriaLabel')">
        <!-- The eyes are holes -->
        <svg class="nb-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M2.6 15.4 C2.9 9.6 6 6.6 10.1 6.5 C14.3 6.5 17.2 9.7 17.5 15.2 Z M5.9 10.6 l2.1 -.2 l.1 2.1 l-2.1 .1z M12 10.4 l2.1 .2 l-.1 2.1 l-2.1 -.2z" />
          <path fill="none" stroke="currentColor" stroke-width="1.9" d="M5.2 2.6 L7.2 7.4 M14.9 2.4 L12.9 7.3" />
        </svg>
      </c-button>
    </c-tooltip>

    <c-tooltip :tooltip="$t('home.nav.about')" position="bottom">
      <c-button class="keep-circle kt-cut-quad kt-quad-5" circle variant="faced" to="/about" :aria-label="$t('home.nav.aboutLabel')">
        <svg class="nb-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M8.1 2.7 L12 2.3 L12.2 5.7 L8 6 Z" />
          <path d="M6.4 7.9 L12 7.6 L12.1 14.2 L14.2 14.1 L14.3 17.2 L6 17.5 L5.9 14.5 L8.2 14.4 L8.1 10.7 L6.5 10.8 Z" />
        </svg>
      </c-button>
    </c-tooltip>
  </div>
</template>

<style lang="less" scoped>
/* The tooltip wrappers are inline blocks, so the text line box made them taller than the
   buttons and pushed the whole titlebar row onto a fractional pixel, which blurred
   the bottom edge of every 1px border in it. Flex wrappers size to the button exactly. */
.navbar-buttons > div,
.navbar-buttons > div > :deep(div:first-child) {
  display: flex;
}

.nb-icon {
  width: 20PX;
  height: 20PX;
}

/* Narrow titlebar: Android is the first button to give up its room so the
   bar stays on one line */
@media (max-width: 520px) {
  .navbar-buttons > .nb-android {
    display: none;
  }
}
</style>
