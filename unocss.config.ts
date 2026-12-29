import {
  defineConfig,
  presetAttributify,
  presetTypography,
  presetUno,
  transformerDirectives,
  transformerVariantGroup,
} from 'unocss';

import { presetScrollbar } from 'unocss-preset-scrollbar';

export default defineConfig({
  presets: [presetUno(), presetAttributify({ ignoreAttributes: ['size'] }), presetTypography(), presetScrollbar()],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  theme: {
    // 85% of UnoCSS's own widths (768, 1024, 1280 and 1536), because everything on a desktop page
    // is that much smaller (src/utils/real-sizes.ts). sm stays, being a phone width.
    breakpoints: {
      'sm': '640px',
      'md': '766px',
      'lg': '870px',
      'xl': '1088px',
      '2xl': '1306px',
    },
    colors: {
      // Theme engine accent: every `*-primary` utility follows the active
      // theme + accent via the CSS variable (no hardcoded color duplication)
      primary: 'var(--kt-accent)',

    },
  },
  shortcuts: {
    'pretty-scrollbar': 'scrollbar scrollbar-rounded scrollbar-thumb-color-gray-300 scrollbar-track-color-gray-100 dark:scrollbar-thumb-color-#424242 dark:scrollbar-track-color-#686868',
    'divider': 'h-1px bg-current op-10',
    'bg-surface': 'bg-#ffffff dark:bg-#232323',
    'bg-background': 'bg-#f1f5f9 dark:bg-#1c1c1c',
  },
});
