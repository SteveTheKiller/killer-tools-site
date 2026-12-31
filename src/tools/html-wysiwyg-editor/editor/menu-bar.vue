<script setup lang="ts">
import type { Editor } from '@tiptap/vue-3';

const props = defineProps<{ editor: Editor }>();
const { editor } = toRefs(props);

const e = () => editor.value;
const { t } = useI18n();
</script>

<template>
  <div class="mb-bar">
    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('bold')" :title="t('tools.html-wysiwyg-editor.ui.bold')" :aria-label="t('tools.html-wysiwyg-editor.ui.bold')" @click="e().chain().focus().toggleBold().run()">
      <kt-icon name="bold" />
    </button>
    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('italic')" :title="t('tools.html-wysiwyg-editor.ui.italic')" :aria-label="t('tools.html-wysiwyg-editor.ui.italic')" @click="e().chain().focus().toggleItalic().run()">
      <kt-icon name="italic" />
    </button>
    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('strike')" :title="t('tools.html-wysiwyg-editor.ui.strike')" :aria-label="t('tools.html-wysiwyg-editor.ui.strike')" @click="e().chain().focus().toggleStrike().run()">
      <kt-icon name="strikethrough" />
    </button>
    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('code')" :title="t('tools.html-wysiwyg-editor.ui.inlineCode')" :aria-label="t('tools.html-wysiwyg-editor.ui.inlineCode')" @click="e().chain().focus().toggleCode().run()">
      <kt-icon name="code" />
    </button>

    <span class="mb-sep" />

    <button class="mb-btn mb-heading kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('heading', { level: 1 })" :title="t('tools.html-wysiwyg-editor.ui.heading1')" :aria-label="t('tools.html-wysiwyg-editor.ui.heading1')" @click="e().chain().focus().toggleHeading({ level: 1 }).run()">
      <kt-icon name="heading" />1
    </button>
    <button class="mb-btn mb-heading kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('heading', { level: 2 })" :title="t('tools.html-wysiwyg-editor.ui.heading2')" :aria-label="t('tools.html-wysiwyg-editor.ui.heading2')" @click="e().chain().focus().toggleHeading({ level: 2 }).run()">
      <kt-icon name="heading" />2
    </button>
    <button class="mb-btn mb-heading kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('heading', { level: 3 })" :title="t('tools.html-wysiwyg-editor.ui.heading3')" :aria-label="t('tools.html-wysiwyg-editor.ui.heading3')" @click="e().chain().focus().toggleHeading({ level: 3 }).run()">
      <kt-icon name="heading" />3
    </button>
    <button class="mb-btn mb-heading kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('heading', { level: 4 })" :title="t('tools.html-wysiwyg-editor.ui.heading4')" :aria-label="t('tools.html-wysiwyg-editor.ui.heading4')" @click="e().chain().focus().toggleHeading({ level: 4 }).run()">
      <kt-icon name="heading" />4
    </button>

    <span class="mb-sep" />

    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('bulletList')" :title="t('tools.html-wysiwyg-editor.ui.bulletList')" :aria-label="t('tools.html-wysiwyg-editor.ui.bulletList')" @click="e().chain().focus().toggleBulletList().run()">
      <kt-icon name="list" />
    </button>
    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('orderedList')" :title="t('tools.html-wysiwyg-editor.ui.orderedList')" :aria-label="t('tools.html-wysiwyg-editor.ui.orderedList')" @click="e().chain().focus().toggleOrderedList().run()">
      <kt-icon name="list-numbered" />
    </button>
    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('codeBlock')" :title="t('tools.html-wysiwyg-editor.ui.codeBlock')" :aria-label="t('tools.html-wysiwyg-editor.ui.codeBlock')" @click="e().chain().focus().toggleCodeBlock().run()">
      <kt-icon name="braces" />
    </button>
    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :aria-pressed="e().isActive('blockquote')" :title="t('tools.html-wysiwyg-editor.ui.blockquote')" :aria-label="t('tools.html-wysiwyg-editor.ui.blockquote')" @click="e().chain().focus().toggleBlockquote().run()">
      <kt-icon name="quote" />
    </button>

    <span class="mb-sep" />

    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :title="t('tools.html-wysiwyg-editor.ui.hardBreak')" :aria-label="t('tools.html-wysiwyg-editor.ui.hardBreak')" @click="e().chain().focus().setHardBreak().run()">
      <kt-icon name="text-wrap" />
    </button>
    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :title="t('tools.html-wysiwyg-editor.ui.clearFormat')" :aria-label="t('tools.html-wysiwyg-editor.ui.clearFormat')" @click="e().chain().focus().clearNodes().unsetAllMarks().run()">
      <kt-icon name="eraser" />
    </button>

    <span class="mb-sep" />

    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :title="t('tools.html-wysiwyg-editor.ui.undo')" :aria-label="t('tools.html-wysiwyg-editor.ui.undo')" @click="e().chain().focus().undo().run()">
      <kt-icon name="undo" />
    </button>
    <button class="mb-btn kt-cut kt-cut-bare kt-cut-icon" :title="t('tools.html-wysiwyg-editor.ui.redo')" :aria-label="t('tools.html-wysiwyg-editor.ui.redo')" @click="e().chain().focus().redo().run()">
      <kt-icon name="redo" />
    </button>
  </div>
</template>

<style scoped>
.mb-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  padding: 8px;
}

.mb-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
}

/* The number stands beside the icon */
.mb-heading {
  width: auto;
  padding: 0 4px;
  gap: 3px;
  font-size: 14PX;
  font-weight: 600;
}

.mb-sep {
  display: inline-block;
  width: 1px;
  height: 18px;
  background: rgba(255, 255, 255, 0.15);
  margin: 0 4px;
}
</style>
