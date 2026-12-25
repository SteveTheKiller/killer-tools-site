<script setup lang="ts">
const { t } = useI18n();
</script>

<template>
  <p class="save-file-note">
    {{ t('components.saveFile.notInApp') }}
  </p>
</template>

<style scoped>
.save-file-note {
  width: 100%;
  margin: 8px 0 0;
  text-align: center;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.78rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.65);
}

html:not(.dark) .save-file-note { color: rgba(0, 0, 0, 0.65); }
</style>
