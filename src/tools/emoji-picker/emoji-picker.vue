<script setup lang="ts">
import type { EmojiInfo } from './emoji.types';
import emojiKeywords from 'emojilib';
import _ from 'lodash';
import emojiUnicodeData from 'unicode-emoji-json';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { useShareLink } from '@/composable/shareLink';

const escapeUnicode = ({ emoji }: { emoji: string }) => emoji.split('').map(unit => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`).join('');
const getEmojiCodePoints = ({ emoji }: { emoji: string }) => emoji.codePointAt(0) ? `0x${emoji.codePointAt(0)?.toString(16)}` : undefined;

const emojis = _.map(emojiUnicodeData, (emojiInfo, emoji) => ({
  ...emojiInfo,
  emoji,
  title: _.capitalize(emojiInfo.name),
  keywords: emojiKeywords[emoji as keyof typeof emojiKeywords],
  codePoints: getEmojiCodePoints({ emoji }),
  unicode: escapeUnicode({ emoji }),
}));

const emojisGroups: { emojiInfos: EmojiInfo[], group: string }[] = _
  .chain(emojis)
  .groupBy('group')
  .map((emojiInfos, group) => ({ group, emojiInfos }))
  .value();

const { t } = useI18n();

const typed = ref('');
useShareLink({ q: typed });
const searchQuery = refDebounced(typed, 500);

const { searchResult } = useFuzzySearch({
  search: searchQuery,
  data: emojis,
  options: {
    keys: ['group', { name: 'name', weight: 3 }, 'keywords', 'unicode', 'codePoints', 'emoji'],
    threshold: 0.3,
    useExtendedSearch: true,
    isCaseSensitive: false,
  },
});
</script>

<template>
  <div class="has-own-share" style="flex: 1 1 900px; max-width: none; margin-top: 0;">
    <c-input-text v-model:value="typed" :placeholder="t('tools.emoji-picker.ui.searchPlaceholder')">
      <template #prefix>
        <kt-icon name="search" mr-6px />
      </template>
    </c-input-text>
    <SearchTip />

    <div v-if="searchQuery.trim().length > 0">
      <div
        v-if="searchResult.length === 0"
        mt-4
        text-20px
        font-bold
      >
        {{ t('tools.emoji-picker.ui.noResults') }}
      </div>

      <div v-else>
        <div class="emoji-found" mt-4 text-20px font-bold>
          {{ t('tools.emoji-picker.ui.searchResult') }}
          <ShareHere />
        </div>

        <emoji-grid class="has-card-edges" :emoji-infos="searchResult" />
      </div>
    </div>

    <div
      v-for="{ group, emojiInfos } in emojisGroups"
      v-else
      :key="group"
    >
      <div mt-4 class="emoji-group-title">
        {{ group }}
      </div>

      <emoji-grid class="has-card-edges" :emoji-infos="emojiInfos" />
    </div>
  </div>
</template>

<style scoped>
@media (max-width: 765px) {
  .emoji-found { display: flex; align-items: center; margin-block: 0 8px; }
}

/* Category headers: family card-title face with text stroke */
.emoji-group-title {
  font-family: var(--kt-font-card-title);
  font-size: 1.25rem;
  font-weight: normal;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.94);
  text-shadow: 0 2px 5px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.5);
}

html:not(.dark) .emoji-group-title {
  color: #1a1a1a;
  text-shadow: none;
}
</style>
