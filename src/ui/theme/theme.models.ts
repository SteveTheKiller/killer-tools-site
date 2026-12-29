import { useStyleStore } from '@/stores/style.store';
import { isDesktop } from '@/utils/px';
import { realTheme } from '@/utils/real-sizes';

export { defineThemes };

function defineThemes<Theme>(themes: { light: Theme, dark: Theme }) {
  return {
    themes,
    useTheme() {
      const styleStore = useStyleStore();
      return computed(() => {
        const theme = themes[styleStore.isDarkTheme ? 'dark' : 'light'];
        return isDesktop.value ? realTheme(theme) : theme;
      });
    },
  };
}
