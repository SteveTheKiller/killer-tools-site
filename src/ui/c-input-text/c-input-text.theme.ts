import { defineThemes } from '../theme/theme.models';

export const { useTheme } = defineThemes({
  dark: {
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderColor: 'rgba(0, 0, 0, 0.35)',

    focus: {
      backgroundColor: 'rgba(0, 0, 0, 0.50)',
    },
  },
  light: {
    backgroundColor: '#f2f2f2',
    borderColor: '#a8a8a8',

    focus: {
      backgroundColor: '#f2f2f2',
    },
  },
});
