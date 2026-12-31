<script lang="ts" setup>
const props = defineProps<{
  title?: string
}>();

const { title } = toRefs(props);
</script>

<template>
  <div class="c-card kt-card">
    <div v-if="title" class="c-card-title">
      {{ title }}
    </div>
    <slot />
  </div>
</template>

<style lang="less" scoped>
.c-card {
  padding: 20px 24px;

  &-title {
    font-size: 16px;
    font-weight: 500;
    margin-bottom: 20px;
  }
}
</style>
