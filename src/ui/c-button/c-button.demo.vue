<script lang="ts" setup>
import _ from 'lodash';

const buttonVariants = ['basic', 'text'] as const;
const buttonTypes = ['default', 'primary'] as const;
const buttonSizes = ['small', 'medium', 'large'] as const;
const pressed = ref(true);
</script>

<template>
  <div v-for="buttonVariant of buttonVariants" :key="buttonVariant">
    <h2>{{ _.capitalize(buttonVariant) }}</h2>

    <div v-for="buttonSize of buttonSizes" :key="buttonSize" mb-2 flex gap-3>
      <c-button
        v-for="buttonType of buttonTypes"
        :key="buttonType"
        :variant="buttonVariant"
        :type="buttonType"
        :size="buttonSize"
      >
        Button
      </c-button>

      <c-button :variant="buttonVariant" :size="buttonSize" :pressed="pressed" @click="pressed = !pressed">
        On and off
      </c-button>

      <c-button :variant="buttonVariant" :size="buttonSize" disabled>
        Disabled
      </c-button>

      <c-button :variant="buttonVariant" :size="buttonSize" circle>
        <icon-mdi-content-copy />
      </c-button>
    </div>
  </div>
</template>
