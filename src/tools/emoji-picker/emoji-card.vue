<script setup lang="ts">
import type { EmojiInfo } from './emoji.types';
import { useCopy } from '@/composable/copy';

const props = (defineProps<{ emojiInfo: EmojiInfo }>());
const { emojiInfo } = toRefs(props);

const { copy } = useCopy();
const { t } = useI18n();
</script>

<template>
  <div class="ec-card kt-card kt-card-button" @click="copy(emojiInfo.emoji, { notificationMessage: t('tools.emoji-picker.ui.emojiCopied', { emoji: emojiInfo.emoji }) })">
    <div class="ec-emoji">
      {{ emojiInfo.emoji }}
    </div>

    <div class="ec-info">
      <div class="ec-title">
        {{ emojiInfo.title }}
      </div>
      <div class="ec-meta">
        <span class="ec-code" @click.stop="copy(emojiInfo.codePoints, { notificationMessage: t('tools.emoji-picker.ui.codePointsCopied', { codePoints: emojiInfo.codePoints }) })">
          {{ emojiInfo.codePoints }}
        </span>
        <span class="ec-code ec-unicode" @click.stop="copy(emojiInfo.unicode, { notificationMessage: t('tools.emoji-picker.ui.unicodeCopied', { unicode: emojiInfo.unicode }) })">
          {{ emojiInfo.unicode }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ec-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  min-width: 0;
}

.ec-emoji {
  font-size: 28px;
  line-height: 1;
  flex-shrink: 0;
  user-select: none;
}

.ec-info {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ec-title {
  font-size: 0.82rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.88);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ec-meta {
  display: flex;
  gap: 6px;
  flex-wrap: nowrap;
  min-width: 0;
}

.ec-code {
  font-size: 0.68rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  color: rgba(255, 255, 255, 0.45);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.1s;
}

.ec-code:hover {
  color: var(--kt-accent);
}

.ec-unicode {
  min-width: 0;
}

/* A phone has nothing to hover over, so the few long ones take a second line */
@media (max-width: 765px) {
  .ec-title { white-space: normal; }
  .ec-code { flex: none; }
  .ec-unicode { flex: 0 1 auto; white-space: normal; overflow-wrap: anywhere; }
}

/* Light mode */
html:not(.dark) .ec-title {
  color: rgba(0, 0, 0, 0.82);
}

html:not(.dark) .ec-code {
  color: rgba(0, 0, 0, 0.58);
}

html:not(.dark) .ec-code:hover {
  color: var(--kt-accent);
}
</style>
