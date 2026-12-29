import { defineThemes } from '../theme/theme.models';
import { appThemes } from '../theme/themes';

const sizes = {
  small: {
    height: '28px',
    fontSize: '12px',
  },
  medium: {
    height: '34px',
    fontSize: '14px',
  },
  large: {
    height: '40px',
    fontSize: '16px',
  },
};

export const { useTheme } = defineThemes({
  dark: {
    sizes,

    backgroundColor: '#333333',
    borderColor: '#333333',
    dropdownShadow: 'rgba(0, 0, 0, 0.2) 0px 8px 24px',

    option: {
      hover: {
        backgroundColor: '#444444',
      },
      active: {
        textColor: appThemes.dark.primary.color,
      },
    },

    focus: {
      backgroundColor: 'rgba(var(--kt-accent-rgb), 0.10)',
    },
  },
  light: {
    sizes,

    backgroundColor: '#f2f2f2',
    borderColor: '#a8a8a8',
    dropdownShadow: 'rgba(0, 0, 0, 0.18) 0px 8px 24px',

    option: {
      hover: {
        backgroundColor: '#d6d6d6',
      },
      active: {
        textColor: appThemes.light.primary.color,
      },
    },

    focus: {
      backgroundColor: '#f2f2f2',
    },
  },
});
