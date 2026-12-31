<script setup lang="ts">
import figlet from 'figlet';
import KtSelect from '@/components/KtSelect.vue';
import { useCopy } from '@/composable/copy';

const { t } = useI18n();

const input = ref('Ascii ART');
const debouncedInput = refDebounced(input, 400);
const font = useStorage('ascii-text-drawer:font', 'Standard');
const width = useStorage('ascii-text-drawer:width', 80);
const output = ref('');
const errored = ref(false);
const processing = ref(false);
const { copy, isJustCopied: copied } = useCopy({ source: output });

figlet.defaults({ fontPath: '/figlet-fonts' });

watchEffect(async () => {
  processing.value = true;
  try {
    const options = { font: font.value as string, width: width.value, whitespaceBreak: true };
    output.value = await new Promise<string>((resolve, reject) =>
      figlet.text(debouncedInput.value, options, (err, text) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(text ?? '');
      }));
    errored.value = false;
  }
  catch {
    if (font.value !== 'Standard') {
      font.value = 'Standard';
    }
    else {
      errored.value = true;
    }
  }
  processing.value = false;
});

const fonts = ['1Row', '3-D', '3D Diagonal', '3D-ASCII', '3x5', '4Max', '5 Line Oblique', 'AMC 3 Line', 'AMC 3 Liv1', 'AMC AAA01', 'AMC Neko', 'AMC Razor', 'AMC Razor2', 'AMC Slash', 'AMC Slider', 'AMC Thin', 'AMC Tubes', 'AMC Untitled', 'ANSI Shadow', 'ASCII New Roman', 'Acrobatic', 'Alligator', 'Alligator2', 'Alpha', 'Alphabet', 'Arrows', 'Avatar', 'B1FF', 'Banner', 'Banner3-D', 'Banner3', 'Banner4', 'Barbwire', 'Basic', 'Bear', 'Bell', 'Benjamin', 'Big Chief', 'Big Money-ne', 'Big Money-nw', 'Big Money-se', 'Big Money-sw', 'Big', 'Bigfig', 'Binary', 'Block', 'Blocks', 'Bloody', 'Bolger', 'Braced', 'Bright', 'Broadway KB', 'Broadway', 'Bubble', 'Bulbhead', 'Caligraphy', 'Caligraphy2', 'Calvin S', 'Cards', 'Catwalk', 'Chiseled', 'Chunky', 'Coinstak', 'Cola', 'Colossal', 'Computer', 'Contessa', 'Contrast', 'Cosmike', 'Crawford', 'Crawford2', 'Crazy', 'Cricket', 'Cursive', 'Cyberlarge', 'Cybermedium', 'Cybersmall', 'Cygnet', 'DANC4', 'DOS Rebel', 'DWhistled', 'Dancing Font', 'Decimal', 'Def Leppard', 'Delta Corps Priest 1', 'Diamond', 'Diet Cola', 'Digital', 'Doh', 'Doom', 'Dot Matrix', 'Double Shorts', 'Double', 'Dr Pepper', 'Efti Chess', 'Efti Font', 'Efti Italic', 'Efti Piti', 'Efti Robot', 'Efti Wall', 'Efti Water', 'Electronic', 'Elite', 'Epic', 'Fender', 'Filter', 'Fire Font-k', 'Fire Font-s', 'Flipped', 'Flower Power', 'Four Tops', 'Fraktur', 'Fun Face', 'Fun Faces', 'Fuzzy', 'Georgi16', 'Georgia11', 'Ghost', 'Ghoulish', 'Glenyn', 'Goofy', 'Gothic', 'Graceful', 'Gradient', 'Graffiti', 'Greek', 'Heart Left', 'Heart Right', 'Henry 3D', 'Hex', 'Hieroglyphs', 'Hollywood', 'Horizontal Left', 'Horizontal Right', 'ICL-1900', 'Impossible', 'Invita', 'Isometric1', 'Isometric2', 'Isometric3', 'Isometric4', 'Italic', 'Ivrit', 'JS Block Letters', 'JS Bracket Letters', 'JS Capital Curves', 'JS Cursive', 'JS Stick Letters', 'Jacky', 'Jazmine', 'Jerusalem', 'Katakana', 'Kban', 'Keyboard', 'Knob', 'Konto Slant', 'Konto', 'LCD', 'Larry 3D 2', 'Larry 3D', 'Lean', 'Letters', 'Lil Devil', 'Line Blocks', 'Linux', 'Lockergnome', 'Madrid', 'Marquee', 'Maxfour', 'Merlin1', 'Merlin2', 'Mike', 'Mini', 'Mirror', 'Mnemonic', 'Modular', 'Morse', 'Morse2', 'Moscow', 'Mshebrew210', 'Muzzle', 'NScript', 'NT Greek', 'NV Script', 'Nancyj-Fancy', 'Nancyj-Improved', 'Nancyj-Underlined', 'Nancyj', 'Nipples', 'O8', 'OS2', 'Octal', 'Ogre', 'Old Banner', 'Patorjk\'s Cheese', 'Patorjk-HeX', 'Pawp', 'Peaks Slant', 'Peaks', 'Pebbles', 'Pepper', 'Poison', 'Puffy', 'Puzzle', 'Pyramid', 'Rammstein', 'Rectangles', 'Red Phoenix', 'Relief', 'Relief2', 'Reverse', 'Roman', 'Rot13', 'Rot13', 'Rotated', 'Rounded', 'Rowan Cap', 'Rozzo', 'Runic', 'Runyc', 'S Blood', 'SL Script', 'Santa Clara', 'Script', 'Serifcap', 'Shadow', 'Shimrod', 'Short', 'Slant Relief', 'Slant', 'Slide', 'Small Caps', 'Small Isometric1', 'Small Keyboard', 'Small Poison', 'Small Script', 'Small Shadow', 'Small Slant', 'Small Tengwar', 'Small', 'Soft', 'Speed', 'Spliff', 'Stacey', 'Stampate', 'Stampatello', 'Standard', 'Star Strips', 'Star Wars', 'Stellar', 'Stforek', 'Stick Letters', 'Stop', 'Straight', 'Stronger Than All', 'Sub-Zero', 'Swamp Land', 'Swan', 'Sweet', 'THIS', 'Tanja', 'Tengwar', 'Term', 'Test1', 'The Edge', 'Thick', 'Thin', 'Thorned', 'Three Point', 'Ticks Slant', 'Ticks', 'Tiles', 'Tinker-Toy', 'Tombstone', 'Train', 'Trek', 'Tsalagi', 'Tubular', 'Twisted', 'Two Point', 'USA Flag', 'Univers', 'Varsity', 'Wavy', 'Weird', 'Wet Letter', 'Whimsy', 'Wow'];

// The list above has Rot13 twice, and the wheel would stop at the first of the two
const fontOptions = [...new Set(fonts)].map(name => ({ label: name, value: name }));
</script>

<template>
  <div class="aa-wrap">
    <!-- LEFT: controls -->
    <div class="aa-left">
      <!-- Text input -->
      <div class="aa-input-card kt-terminal">
        <div class="kt-terminal-bar">
          <span class="kt-terminal-bar-title">{{ t('tools.ascii-text-drawer.ui.yourText') }}</span>
        </div>
        <div class="aa-input-area">
          <textarea
            v-model="input"
            class="aa-textarea kt-field"
            :placeholder="t('tools.ascii-text-drawer.ui.textPlaceholder')"
            rows="6"
            spellcheck="false"
            autofocus
          />
        </div>
      </div>

      <!-- Controls -->
      <div class="aa-controls kt-terminal">
        <div class="kt-terminal-bar">
          <span class="kt-terminal-bar-title">{{ t('tools.ascii-text-drawer.ui.options') }}</span>
        </div>
        <div class="aa-controls-body">
          <!-- Font searchable dropdown -->
          <div class="aa-field aa-field-grow">
            <span class="aa-label">{{ t('tools.ascii-text-drawer.ui.font') }}</span>
            <KtSelect v-model:value="font" :options="fontOptions" :label="t('tools.ascii-text-drawer.ui.font')" searchable wheel />
          </div>

          <!-- Width stepper -->
          <div class="aa-field">
            <span class="aa-label">{{ t('tools.ascii-text-drawer.ui.width') }}</span>
            <div class="aa-stepper kt-field">
              <button class="aa-step-btn kt-cut kt-cut-bare kt-cut-inside" :disabled="width <= 0" @click="width = Math.max(0, width - 5)">
                −
              </button>
              <input v-model.number="width" class="aa-step-input" type="number" min="0" max="10000">
              <button class="aa-step-btn kt-cut kt-cut-bare kt-cut-inside" @click="width = Math.min(10000, width + 5)">
                +
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- RIGHT: output -->
    <div class="aa-right">
      <!-- Loading -->
      <div v-if="processing" class="aa-output-wrap kt-terminal">
        <div class="kt-terminal-bar">
          <span class="kt-terminal-bar-title">{{ t('tools.ascii-text-drawer.ui.output') }}</span>
        </div>
        <div class="aa-loading">
          <span class="aa-loading-dot" />
          {{ t('tools.ascii-text-drawer.ui.loadingFont') }}
        </div>
      </div>

      <!-- Error -->
      <div v-else-if="errored" class="aa-output-wrap kt-terminal">
        <div class="kt-terminal-bar">
          <span class="kt-terminal-bar-title">{{ t('tools.ascii-text-drawer.ui.output') }}</span>
        </div>
        <ErrorText class="aa-error">
          {{ t('tools.ascii-text-drawer.ui.error') }}
        </ErrorText>
      </div>

      <!-- Output -->
      <div v-else class="aa-output-wrap kt-terminal">
        <div class="kt-terminal-bar">
          <span class="kt-terminal-bar-title">{{ t('tools.ascii-text-drawer.ui.output') }}</span>
          <button class="aa-copy-btn kt-cut kt-cut-gray" @click="copy()">
            <kt-icon v-if="copied" name="check" />
            <kt-icon v-else name="copy" />
            {{ copied ? t('tools.ascii-text-drawer.ui.copied') : t('tools.ascii-text-drawer.ui.copy') }}
          </button>
        </div>
        <div class="aa-pre-scroll">
          <pre class="aa-pre">{{ output }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ── 2-column layout ── */
.aa-wrap {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 14px;
  width: 100%;
  align-items: start;
}

@media (max-width: 765px) {
  .aa-wrap {
    grid-template-columns: 1fr;
  }
}

.aa-left {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.aa-right {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

/* ── Input card ── */
.aa-input-card {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* The field's line and padding and this make 10px 12px, so the words stay where they were */
.aa-input-area {
  padding: 2px 3px;
}

.aa-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 7px 8px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.85);
  resize: none;
  line-height: 1.6;
}

.aa-textarea::placeholder { color: rgba(255, 255, 255, 0.45); }

/* ── Controls card ── */
.aa-controls {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.aa-controls-body {
  display: flex;
  gap: 12px;
  align-items: flex-end;
  padding: 12px;
}

/* ── Field ── */
.aa-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.aa-field-grow { flex: 1; min-width: 0; }

.aa-label {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* ── Width stepper ── */
.aa-stepper {
  display: inline-flex;
  align-items: center;
  height: 32px;
}

.aa-step-btn {
  width: 32px;
  height: 32px;
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.aa-step-input {
  width: 56px;
  text-align: center;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.85rem;
  color: var(--kt-accent);
  appearance: textfield;
  -moz-appearance: textfield;
}

.aa-step-input::-webkit-inner-spin-button,
.aa-step-input::-webkit-outer-spin-button { -webkit-appearance: none; }

/* ── Output card ── */
.aa-output-wrap {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  height: 100%;
}

.aa-copy-btn {
  margin-left: auto;
}

.aa-pre-scroll {
  overflow-x: auto;
}

.aa-pre {
  margin: 0;
  padding: 14px 16px;
  background: transparent;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  color: var(--kt-accent);
  white-space: pre;
  line-height: 1.4;
  min-width: max-content;
}

/* ── Loading / Error ── */
.aa-loading {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.4);
}

.aa-loading-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--kt-accent);
  animation: aa-pulse 1s ease-in-out infinite;
}

@keyframes aa-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.2; }
}

.aa-error {
  padding: 10px 12px;
  font-size: 0.8rem;
}

/* ── Copy button ── */
.aa-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  font-size: 0.67rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* ── Light mode ── */
html:not(.dark) .aa-pre { color: rgba(0, 0, 0, 0.82); }
</style>
