<script setup lang="ts">
import { useHead } from '@unhead/vue';
import { picture } from '@/utils/px';

const { t } = useI18n();

const pageTitle = computed(() => `Killer Tools | ${t('metadata.androidTitle')}`);
const pageDescription = computed(() => t('metadata.androidDescription'));
const pageUrl = 'https://killertools.net/android';
useHead({
  title: pageTitle,
  link: [{ rel: 'canonical', href: pageUrl }],
  meta: [
    { name: 'description', content: pageDescription },
    { property: 'og:title', content: pageTitle },
    { property: 'og:description', content: pageDescription },
    { property: 'og:url', content: pageUrl },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:title', content: pageTitle },
    { name: 'twitter:description', content: pageDescription },
  ],
});
</script>

<!-- eslint-disable vue/singleline-html-element-content-newline, vue/multiline-html-element-content-newline -->
<template>
  <div class="android-wrapper">

    <!-- Hero: horizontal lockup + Android robot. Frameless on purpose: the art
         carries its own grained background, so no g-card border/accent edge -->
    <div class="hero-card">
      <!-- The hidden one is not loaded until the theme needs it -->
      <img class="hero-img on-dark" src="/android-feature.png" width="1772" height="291" loading="lazy" :alt="t('pages.androidApp.heroAlt')">
      <img class="hero-img on-light" src="/android-feature-light.png" width="1772" height="291" loading="lazy" :alt="t('pages.androidApp.heroAlt')">
    </div>
    <p class="robot-attrib">
      {{ t('pages.androidApp.robotAttribution') }}
    </p>

    <div class="android-main">

      <!-- Left: what the app is (family grunge card, same recipe as About) -->
      <div class="g-card kt-card">
        <div class="card-body">
          <div class="prompt-line">
            <img class="site-icon" v-bind="picture('/android-chrome-192x192.png', 44)" alt="">
            <h1 class="site-title killer-font">{{ t('pages.androidApp.heading') }}</h1>
          </div>
          <p>
            {{ t('pages.androidApp.introBody1') }}
          </p>
          <p>
            {{ t('pages.androidApp.introBody2') }}
          </p>
          <p class="last">
            {{ t('pages.androidApp.betaStatusPrefix') }} <strong>{{ t('pages.androidApp.betaStatusStrong') }}</strong>{{ t('pages.androidApp.betaStatusSuffix') }}
          </p>
        </div>
      </div>

      <!-- Right: how to join the beta -->
      <div class="g-card kt-card">
        <h2 class="also-heading killer-font">{{ t('pages.androidApp.joinBetaHeading') }}</h2>
        <p class="steps-intro">
          {{ t('pages.androidApp.joinBetaIntroPrefix') }} <strong>{{ t('pages.androidApp.joinBetaIntroStrong') }}</strong> {{ t('pages.androidApp.joinBetaIntroSuffix') }}
        </p>
        <ol class="steps">
          <li>
            <a href="https://groups.google.com/g/killer-tools-beta-testers" target="_blank" rel="noopener">{{ t('pages.androidApp.step1LinkText') }}</a>
            {{ t('pages.androidApp.step1Suffix') }}
          </li>
          <li>
            <a href="https://play.google.com/apps/testing/net.killertools.paid" target="_blank" rel="noopener">{{ t('pages.androidApp.step2LinkText') }}</a>
            {{ t('pages.androidApp.step2Suffix') }}
          </li>
          <li>
            <a href="https://play.google.com/store/apps/details?id=net.killertools.paid" target="_blank" rel="noopener">{{ t('pages.androidApp.step3LinkText') }}</a>
            {{ t('pages.androidApp.step3Suffix') }}
          </li>
        </ol>
        <p class="steps-note">
          <strong>{{ t('pages.androidApp.sameAccountStrong') }}</strong>{{ t('pages.androidApp.sameAccountSuffix') }}
        </p>
        <p class="last">
          {{ t('pages.androidApp.feedbackPrefix') }}
          <a href="mailto:feedback@killertools.net">feedback@killertools.net</a>
        </p>
      </div>

    </div>

  </div>
</template>

<style scoped>
.android-wrapper {
  width: 100%;
  font-family: var(--kt-font-ui);
  font-size: 16px;
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* Hero banner: frameless image block */
.hero-card {
  margin-top: 12px;
  line-height: 0;
  border-radius: var(--kt-corner);
  overflow: hidden;
}

.hero-img {
  display: block;
  width: 100%;
  height: auto;
}

.hero-img.on-light,
html[data-kt-theme='light'] .hero-img.on-dark { display: none; }
html[data-kt-theme='light'] .hero-img.on-light { display: block; }

/* Google's required attribution for the Android robot */
.robot-attrib {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  margin: 6px 2px 0;
  line-height: 1.4;
}

html:not(.dark) .robot-attrib { color: rgba(0, 0, 0, 0.62); }

.android-main {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  align-items: start;
  padding-top: 24px;
}

@media (max-width: 892px) {
  .android-main { grid-template-columns: 1fr; }
}

/* ── Grunge (family) pieces: header faces + grained card surface ── */
.killer-font {
  font-family: var(--kt-font-card-title);
  font-weight: normal;
  letter-spacing: 0.5px;
}

.site-title.killer-font {
  font-family: var(--kt-font-page-title);
}

.g-card { padding: 18px 24px 22px; }

.also-heading {
  font-size: 20px;
  color: #e0e0e0;
  margin: 0 0 14px 0;
  text-shadow: 0 2px 5px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.5);
}

.card-body {
  padding: 0;
  line-height: 1.65;
  color: rgba(255, 255, 255, 0.85);
}

.prompt-line {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 14px;
}

.site-icon {
  width: 44px;
  height: 44px;
  object-fit: contain;
  flex-shrink: 0;
  align-self: center;
}

.site-title {
  font-size: 22px;
  font-weight: normal;
  color: var(--kt-accent);
  /* Room for the marker stroke beside the icon */
  margin: 0 calc(7em / 13);
}

p { margin: 0 0 10px 0; line-height: 1.65; color: rgba(255, 255, 255, 0.85); }
p.last { margin-bottom: 0; }

a { color: var(--kt-accent); text-decoration: none; transition: color 0.15s; }
a:hover { color: var(--kt-accent-2); text-decoration: underline; }

.steps-intro { margin-bottom: 12px; }

.steps {
  margin: 0 0 12px 0;
  padding-left: 22px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  line-height: 1.65;
  color: rgba(255, 255, 255, 0.85);
}

.steps-note { color: rgba(255, 255, 255, 0.72); }

/* ── Light mode overrides (same pattern as About.vue) ── */
html:not(.dark) .also-heading { color: #1a1a1a; text-shadow: none; }
html:not(.dark) .card-body { color: rgba(0, 0, 0, 0.75); }
html:not(.dark) p { color: rgba(0, 0, 0, 0.75); }
html:not(.dark) .steps { color: rgba(0, 0, 0, 0.75); }
html:not(.dark) .steps-note { color: rgba(0, 0, 0, 0.62); }
html:not(.dark) .site-title { color: var(--kt-accent); text-shadow: none; }
html:not(.dark) a { color: var(--kt-accent); }
html:not(.dark) a:hover { color: var(--kt-accent-2); }
</style>
