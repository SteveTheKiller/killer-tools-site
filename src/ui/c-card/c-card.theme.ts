import { defineThemes } from '../theme/theme.models';

export const { useTheme } = defineThemes({
  dark: {
    backgroundColor: '#232323',
    borderColor: '#282828',
  },
  light: {
    backgroundColor: '#e6e6e6',
    borderColor: '#c0c0c0',
  },
});
