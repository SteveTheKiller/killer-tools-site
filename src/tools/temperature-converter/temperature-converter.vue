<script setup lang="ts">
import _ from 'lodash';
import {
  convertCelsiusToKelvin,
  convertDelisleToKelvin,
  convertFahrenheitToKelvin,
  convertKelvinToCelsius,
  convertKelvinToDelisle,
  convertKelvinToFahrenheit,
  convertKelvinToNewton,
  convertKelvinToRankine,
  convertKelvinToReaumur,
  convertKelvinToRomer,
  convertNewtonToKelvin,
  convertRankineToKelvin,
  convertReaumurToKelvin,
  convertRomerToKelvin,
  isBelowAbsoluteZero,
  roundTemperature,
} from './temperature-converter.models';

type TemperatureScale = 'kelvin' | 'celsius' | 'fahrenheit' | 'rankine' | 'delisle' | 'newton' | 'reaumur' | 'romer';

const { t } = useI18n();

const units = reactive<
  Record<string | TemperatureScale, { title: string, unit: string, ref: number | '', toKelvin: (v: number) => number, fromKelvin: (v: number) => number }>
>({
  kelvin: { title: t('tools.temperature-converter.ui.kelvin'), unit: 'K', ref: 0, toKelvin: _.identity, fromKelvin: _.identity },
  celsius: { title: t('tools.temperature-converter.ui.celsius'), unit: '°C', ref: 0, toKelvin: convertCelsiusToKelvin, fromKelvin: convertKelvinToCelsius },
  fahrenheit: { title: t('tools.temperature-converter.ui.fahrenheit'), unit: '°F', ref: 0, toKelvin: convertFahrenheitToKelvin, fromKelvin: convertKelvinToFahrenheit },
  rankine: { title: t('tools.temperature-converter.ui.rankine'), unit: '°R', ref: 0, toKelvin: convertRankineToKelvin, fromKelvin: convertKelvinToRankine },
  delisle: { title: t('tools.temperature-converter.ui.delisle'), unit: '°De', ref: 0, toKelvin: convertDelisleToKelvin, fromKelvin: convertKelvinToDelisle },
  newton: { title: t('tools.temperature-converter.ui.newton'), unit: '°N', ref: 0, toKelvin: convertNewtonToKelvin, fromKelvin: convertKelvinToNewton },
  reaumur: { title: t('tools.temperature-converter.ui.reaumur'), unit: '°Ré', ref: 0, toKelvin: convertReaumurToKelvin, fromKelvin: convertKelvinToReaumur },
  romer: { title: t('tools.temperature-converter.ui.romer'), unit: '°Rø', ref: 0, toKelvin: convertRomerToKelvin, fromKelvin: convertKelvinToRomer },
});

// Absolute zero on the scale of the row that is colder than that.
const absoluteZero = ref('');

function update(key: TemperatureScale) {
  const { ref: value, unit, toKelvin, fromKelvin } = units[key];
  const kelvins = toKelvin(value || 0);
  const isTooCold = isBelowAbsoluteZero(kelvins);
  absoluteZero.value = isTooCold ? `${roundTemperature(fromKelvin(0))} ${unit}` : '';
  _.chain(units)
    .omit(key)
    .forEach(({ fromKelvin }, index) => {
      units[index].ref = isTooCold ? '' : roundTemperature(fromKelvin(kelvins));
    })
    .value();
}

update('kelvin');
</script>

<template>
  <div class="tc-wrap">
    <div class="tc-terminal">
      <div
        v-for="[key, { title, unit }] in Object.entries(units)"
        :key="key"
        class="tc-row"
      >
        <span class="tc-prompt">&gt;_</span>
        <span class="tc-label">{{ title }}</span>
        <input
          v-model.number="units[key].ref"
          class="tc-input"
          type="number"
          spellcheck="false"
          @input="update(key as TemperatureScale)"
        >
        <span class="tc-unit">{{ unit }}</span>
      </div>
    </div>
    <ErrorText v-if="absoluteZero" class="tc-error">
      {{ t('tools.temperature-converter.ui.belowAbsoluteZero', { absoluteZero }) }}
    </ErrorText>
  </div>
</template>

<style scoped>
.tc-wrap {
  flex: 1 1 420px;
  max-width: 720px;
}

.tc-terminal {
  background: var(--kt-term-bg, #0a0a0a) var(--kt-grain-img, url('/grain-a12.png')) repeat !important;
  background-size: 256px 256px !important;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.3);
  border-radius: 8px;
  overflow: hidden;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.tc-row {
  display: grid;
  grid-template-columns: auto 120px 1fr 52px;
  align-items: center;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.07);
  transition: background 0.1s;
}

.tc-row:last-child {
  border-bottom: none;
}

.tc-row:focus-within {
  background: rgba(var(--kt-accent-rgb), 0.04);
}

.tc-prompt {
  color: rgba(var(--kt-accent-rgb), 0.5);
  font-weight: 600;
  font-size: 0.75rem;
  user-select: none;
  padding: 0 8px 0 12px;
}

.tc-label {
  color: rgba(255, 255, 255, 0.45);
  font-size: 0.78rem;
  white-space: nowrap;
  padding: 9px 0;
}

.tc-input {
  background: transparent !important;
  border: none;
  border-left: 1px solid rgba(var(--kt-accent-rgb), 0.08);
  border-right: 1px solid rgba(var(--kt-accent-rgb), 0.08);
  outline: none;
  padding: 9px 12px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.9rem;
  color: var(--kt-accent);
  width: 100%;
  box-sizing: border-box;
  -moz-appearance: textfield;
  appearance: textfield;
}

.tc-input::-webkit-inner-spin-button,
.tc-input::-webkit-outer-spin-button {
  -webkit-appearance: none;
}

.tc-error {
  margin-top: 8px;
}

.tc-unit {
  text-align: center;
  font-size: 0.72rem;
  color: rgba(var(--kt-accent-rgb), 0.85);
  padding: 0 8px;
  white-space: nowrap;
}
</style>
