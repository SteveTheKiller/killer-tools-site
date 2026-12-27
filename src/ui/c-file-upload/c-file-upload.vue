<script lang="ts" setup>
import _ from 'lodash';

const props = withDefaults(defineProps<{
  multiple?: boolean
  accept?: string
  title?: string
}>(), {
  multiple: false,
  accept: undefined,
  title: undefined,
});

const emit = defineEmits<{
  (event: 'filesUpload', files: File[]): void
  (event: 'fileUpload', file: File): void
}>();
const { t } = useI18n();
const { title: rawTitle } = toRefs(props);
const displayTitle = computed(() => rawTitle.value ?? t('ui.fileUpload.defaultTitle'));

const { multiple } = toRefs(props);

const isOverDropZone = ref(false);

const fileInput = ref<HTMLInputElement | null>(null);

function triggerFileInput() {
  fileInput.value?.click();
}

function handleFileInput(event: Event) {
  const files = (event.target as HTMLInputElement).files;

  handleUpload(files);
}

function handleDrop(event: DragEvent) {
  event.preventDefault();
  const files = event.dataTransfer?.files;

  handleUpload(files);
}

function handleUpload(files: FileList | null | undefined) {
  if (_.isNil(files) || _.isEmpty(files)) {
    return;
  }

  if (multiple.value) {
    emit('filesUpload', Array.from(files));
    return;
  }

  emit('fileUpload', files[0]);
}
</script>

<template>
  <div
    class="flex flex-col cursor-pointer items-center justify-center border-2px border-gray-300 border-opacity-50 rounded-lg border-dashed p-8 transition-colors"
    :class="{
      'border-primary border-opacity-100': isOverDropZone,
    }"
    @click="triggerFileInput"
    @drop.prevent="handleDrop"
    @dragover.prevent
    @dragenter="isOverDropZone = true"
    @dragleave="isOverDropZone = false"
  >
    <input
      ref="fileInput"
      type="file"
      class="hidden"
      :multiple="multiple"
      :accept="accept"
      @change="handleFileInput"
    >
    <slot>
      <span op-70>
        {{ displayTitle }}
      </span>

      <!-- separator -->
      <div my-4 w-full flex items-center justify-center op-70>
        <div class="h-1px max-w-100px flex-1 bg-gray-300 op-50" />
        <div class="mx-2 text-gray-400">
          {{ t('ui.fileUpload.or') }}
        </div>
        <div class="h-1px max-w-100px flex-1 bg-gray-300 op-50" />
      </div>

      <button type="button" class="fu-browse-btn">
        {{ t('ui.fileUpload.browseFiles') }}
      </button>
    </slot>
  </div>
</template>

<style scoped>
.fu-browse-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 18px;
  border-radius: 6px;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.45);
  background: rgba(0, 0, 0, 0.35);
  color: var(--kt-accent);
  font-size: 0.82rem;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}

.fu-browse-btn:hover {
  background: rgba(0, 0, 0, 0.50);
  border-color: rgba(var(--kt-accent-rgb), 0.70);
  color: var(--kt-accent);
}

html:not(.dark) .fu-browse-btn {
  background: rgba(var(--kt-accent-rgb), 0.10);
  border-color: rgba(var(--kt-accent-rgb), 0.45);
  color: var(--kt-accent-2);
}

html:not(.dark) .fu-browse-btn:hover {
  background: rgba(var(--kt-accent-rgb), 0.18);
  border-color: rgba(var(--kt-accent-rgb), 0.70);
  color: #083d1a;
}
</style>
