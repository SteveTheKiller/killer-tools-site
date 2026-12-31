<script lang="ts" setup>
import type { IconName } from '@/icons';
import type { Tool } from '@/tools/tools.types';
import { useHead } from '@unhead/vue';

import { useRoute } from 'vue-router';
import FavoriteButton from '@/components/FavoriteButton.vue';
import ShareLink from '@/components/ShareLink.vue';
import { shared } from '@/composable/shareLink';
import { withoutSlash } from '@/utils/without-slash';
import BaseLayout from './base.layout.vue';

const route = useRoute();
const { t } = useI18n();
const toolPath = computed<string>(() => withoutSlash(route.path.trim()));
const i18nKey = computed<string>(() => toolPath.value.replace('/', ''));
const toolTitle = computed<string>(() => t(`tools.${i18nKey.value}.title`, String(route.meta.name)));
const toolDescription = computed<string>(() => t(`tools.${i18nKey.value}.description`, String(route.meta.description)));

const head = computed(() => {
  const title = `${toolTitle.value} | Killer Tools`;
  const description = toolDescription.value;
  const url = `https://killertools.net${route.path}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    'name': toolTitle.value,
    'description': description,
    'url': url,
    'applicationCategory': 'DeveloperApplication',
    'operatingSystem': 'Any',
    'offers': {
      '@type': 'Offer',
      'price': '0',
      'priceCurrency': 'USD',
    },
    'publisher': {
      '@type': 'Organization',
      'name': 'Killer Tools',
      'url': 'https://killertools.net',
    },
  };
  return {
    title,
    link: [
      { rel: 'canonical' as const, href: url },
    ],
    meta: [
      { name: 'description', content: description },
      { name: 'keywords', content: ((route.meta.keywords ?? []) as string[]).join(',') },
      // Open Graph
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:type', content: 'website' },
      // Twitter
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
    ],
    script: [
      {
        type: 'application/ld+json' as const,
        textContent: JSON.stringify(jsonLd),
      },
    ],
  };
});
useHead({
  // The dot is where index.html cuts it for the visit counter, which must not hear what somebody looked for
  title: computed(() => [shared.value?.title.value, head.value.title].filter(Boolean).join(' · ')),
  link: computed(() => head.value.link),
  meta: computed(() => head.value.meta),
  script: computed(() => head.value.script),
});
const isFullscreen = computed<boolean>(() => !!route.meta.fullscreen);
const noHeader = computed<boolean>(() => !!route.meta.noHeader);
const headerLink = computed<{ label: string, href: string } | undefined>(
  () => route.meta.headerLink as { label: string, href: string } | undefined,
);
</script>

<template>
  <BaseLayout>
    <div :class="isFullscreen ? 'tool-wrapper-fullscreen' : 'tool-wrapper'">
      <div v-if="isFullscreen && !noHeader" class="tool-header-compact">
        <div class="tool-header-compact-name">
          <KtIcon v-if="route.meta.icon" class="tool-header-icon" :name="route.meta.icon as IconName" large alive />
          <div class="tool-header-compact-left">
            <span class="tool-title-compact" role="heading" aria-level="1">{{ toolTitle }}</span>
            <span class="tool-desc-compact">{{ toolDescription }}</span>
          </div>
        </div>
        <div id="tool-header-extra" class="tool-header-extra" />
        <div class="tool-header-compact-right">
          <a
            v-if="headerLink"
            :href="headerLink.href"
            target="_blank"
            class="tool-header-link"
            :aria-label="headerLink.label"
            :title="headerLink.label"
          >
            <!-- GitHub links show the logo instead of text -->
            <icon-mdi-github v-if="/github/i.test(headerLink.label)" class="tool-header-link-icon" />
            <template v-else>
              {{ headerLink.label }}
            </template>
          </a>
          <ShareLink :title="toolTitle" />
          <FavoriteButton :tool="{ name: route.meta.name, path: toolPath } as Tool" />
        </div>
      </div>
      <div v-else-if="!isFullscreen" class="tool-layout">
        <div class="tool-header">
          <div flex flex-nowrap items-center justify-between>
            <KtIcon v-if="route.meta.icon" class="tool-header-icon" :name="route.meta.icon as IconName" large alive />
            <n-h1 flex-1>
              {{ toolTitle }}
            </n-h1>
            <div>
              <FavoriteButton :tool="{ name: route.meta.name, path: toolPath } as Tool" />
            </div>
          </div>
          <div class="separator" />
          <div class="description">
            {{ toolDescription }}
          </div>
        </div>
      </div>
      <div :class="isFullscreen ? 'tool-content tool-content-fullscreen' : 'tool-content'">
        <slot />
      </div>
    </div>
  </BaseLayout>
</template>

<style lang="less" scoped>
.tool-header-compact {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px 6px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  margin-bottom: 8px;

  /* The icon has an empty rim of 4 pixels, and the titles need the room */
  @media (max-width: 765px) {
    padding-inline: 12px;
  }
}

/* Clear of the marker stroke, which reaches past the name by up to 8/13 of its size */
.tool-header-icon {
  margin-inline-end: 20PX;

  .tool-header & {
    margin-inline-end: 25PX;
  }

  /* Nearly as tall as the title and one row of the byline, which are 54 pixels, and in their middle. With more rows it stays up there. */
  .tool-header-compact &.kt-icon {
    width: 48PX !important;
    height: 48PX !important;
    margin-block-start: 3PX;
    margin-inline-end: 18PX;

    @media (max-width: 765px) {
      width: 40PX !important;
      height: 40PX !important;
      margin-block-start: 0;
      margin-inline-end: 20PX;
    }
  }
}

.tool-header-compact-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1 1 auto;
  min-width: 0;
}

.tool-header-compact-name {
  display: flex;
  align-items: flex-start;
  /* A long description wraps instead of running off the screen's edge */
  flex: 0 1 auto;
  min-width: 0;

  /* Once the center slot is gone, the left column has all the room */
  @media (max-width: 1020px) {
    flex: 1 1 auto;
  }
}

/* Center slot: tools can Teleport contextual info into the header dead zone */
.tool-header-extra {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0 24px;

  @media (max-width: 1020px) {
    display: none;
  }
}

/* Page title: big page-title-face heading in the accent color (landing style),
   sized above the card titles so the hierarchy reads right */
.tool-title-compact {
  font-family: var(--kt-font-page-title);
  font-size: 2rem;
  font-weight: normal;
  line-height: 1.15;
  opacity: 1;
  color: var(--kt-accent);
  letter-spacing: 0.5px;
  text-transform: none;
  text-shadow: 0 2px 5px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.5);

  /* Some languages name a tool in one word that is wider than a phone, so there it may break. */
  @media (max-width: 640px) {
    hyphens: auto;
    overflow-wrap: anywhere;
  }
}

:global(html:not(.dark)) .tool-title-compact {
  opacity: 1;
  color: var(--kt-accent);
  text-shadow: none;
}

.tool-header-compact-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  /* Clear of the name's stroke, as the icon on the other side */
  margin-inline-start: 20PX;
}

/* On a phone a tool with this class has the link button at its results */
@media (max-width: 765px) {
  .tool-header-compact:has(+ .tool-content .has-own-share) ::v-deep(.share-link) { display: none; }
}

.tool-header-link {
  font-size: 0.8rem;
  opacity: 1;
  color: rgba(255, 255, 255, 0.75);
  text-decoration: none;
  transition: color 0.15s;
  display: inline-flex;
  align-items: center;
}

/* GitHub logo replaces the text label, sized up */
.tool-header-link-icon {
  font-size: 30px;
  display: block;

  &:hover {
    color: rgba(255, 255, 255, 1);
  }
}

.tool-desc-compact {
  font-size: 0.75rem;
  line-height: 1.75;
  opacity: 1;
  color: rgba(255, 255, 255, 0.82);
}

:global(html:not(.dark)) .tool-desc-compact {
  opacity: 1;
  color: rgba(0, 0, 0, 0.72);
}

/* Every tool starts at the same edge. A tool only says how wide its own content may be, and none gets wider than this. */
.tool-content {
  max-inline-size: 1600PX;
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 8px;

  ::v-deep(& > *) {
    flex: 0 1 600px;
    /* min-width:auto blocks flex shrink at the item's min-content width,
       which made wide tools (photo calculators) overflow the pane on
       phones. 0 lets every tool shrink to the pane and wrap internally. */
    min-width: 0;
  }

  @media (max-width: 640px) {
    ::v-deep(& > *) {
      flex: 1 1 100%;
    }
  }
}

/* The part where you type and choose, a field alone or in a row with its buttons, is never wider than 860 pixels. A
   field for a whole text is content. */
.tool-content {
  ::v-deep(& > * > .c-input-text:not(.multiline)),
  ::v-deep(& > * > :has(> .c-input-text:not(.multiline))) {
    max-inline-size: 860PX;
  }

  /* Long words make the field smaller. They don't push a button onto the next row. */
  @media (min-width: 1100px) {
    ::v-deep(& > * > :has(> .c-input-text:not(.multiline))) {
      flex-wrap: nowrap;
    }
  }

  /* A tool's own field and its settings. What is left of the row stays empty, so nothing moves up beside them, unless
     the tool wants that and sets --beside to 0. */
  ::v-deep(& > * > :is([class$="-controls"], [class$="-input-area"])) {
    max-inline-size: 860PX;
    margin-inline-end: ~'var(--beside, max(0px, 100% - 860PX))';
    justify-content: flex-start;
  }
}

.tool-content-fullscreen {
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: flex-start;
  flex-wrap: wrap;
  /* KillerUI card spacing: the pane supplies the 8px edge, cards sit 8px apart */
  gap: 8px;
  padding: 0;

  ::v-deep(& > *) {
    flex: 0 1 600px;
    min-width: 0; /* same shrink release as .tool-content */
  }

  @media (max-width: 640px) {
    ::v-deep(& > *) {
      flex: 1 1 100%;
    }
  }
}

.tool-layout {
  max-width: 600px;
  margin: 0 auto;
  box-sizing: border-box;

  .tool-header {
    padding: 40px 0;
    width: 100%;

    .n-h1 {
      opacity: 1;
      font-size: 40px;
      font-weight: 400;
      margin: 0;
      line-height: 1;
    }

    .separator {
      width: 200px;
      height: 2px;
      background: rgb(161, 161, 161);
      opacity: 0.2;

      margin: 10px 0;
    }

    .description {
      margin: 0;
      opacity: 1;
      color: rgba(255, 255, 255, 0.82);
    }
  }
}
</style>
