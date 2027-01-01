<script setup lang="ts">
import db from 'oui-data';
import { useShareLink } from '@/composable/shareLink';
import { macAddressValidationRules } from '@/utils/macAddress';
import { isPrivateMacAddress } from '@/utils/privateMac';

const { t } = useI18n();

const getVendorValue = (address: string) => address.trim().replace(/[.:-]/g, '').toUpperCase().substring(0, 6);

const macAddress = ref('20:37:06:12:34:56');
useShareLink({ q: macAddress });
const details = computed<string | undefined>(() => (db as Record<string, string>)[getVendorValue(macAddress.value)]);
const lines = computed(() => details.value?.split('\n').filter(l => l.trim()) ?? []);

const copied = ref(false);
async function copyVendor() {
  if (!details.value) {
    return;
  }
  await navigator.clipboard.writeText(details.value);
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 2000);
}
</script>

<template>
  <div class="mac-tool has-own-share">
    <c-input-text
      v-model:value="macAddress"
      :label="t('tools.mac-address-lookup.ui.macAddressLabel')"
      placeholder="20:37:06:12:34:56"
      clearable
      autofocus
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      :validation-rules="macAddressValidationRules"
      class="kt-data"
    />
    <SearchTip />

    <div class="kt-terminal has-card-edges">
      <div
        class="kt-terminal-bar"
        :class="{ 'kt-terminal-bar--copied': copied }"
        :style="details ? 'cursor: pointer' : ''"
        :title="details ? (copied ? t('tools.mac-address-lookup.ui.copiedTooltip') : t('tools.mac-address-lookup.ui.copyTooltip')) : ''"
        @click="copyVendor"
      >
        <span class="kt-terminal-bar-title">{{ copied ? t('tools.mac-address-lookup.ui.copiedTitle') : t('tools.mac-address-lookup.ui.vendorInfoTitle') }}</span>
        <ShareHere @click.stop />
      </div>

      <div v-if="lines.length" class="kt-rows">
        <div
          v-for="(line, i) in lines"
          :key="i"
          class="kt-row mac-row"
        >
          <code class="kt-value">{{ line }}</code>
        </div>
      </div>
      <div v-else class="kt-row mac-row">
        <code class="kt-fallback">{{ t(isPrivateMacAddress(macAddress) ? 'tools.mac-address-lookup.ui.privateAddress' : 'tools.mac-address-lookup.ui.unknownVendor') }}</code>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Scoped overrides beat NaiveUI's injected backgrounds */
/* bar color now from global kt-terminal.css var(--kt-term-bar-bg) */
.kt-row { background: transparent !important; }
.kt-row:hover { background: rgba(var(--kt-accent-rgb), 0.05) !important; }

.mac-tool {
  flex: 1 1 900px;
  max-width: none;
}

.mac-row {
  grid-template-columns: 1fr;
  padding: 6px 12px;
}

/* As in the other lookup tools */
.mac-row code { font-family: var(--kt-font-data); font-size: 0.82rem; }
</style>
