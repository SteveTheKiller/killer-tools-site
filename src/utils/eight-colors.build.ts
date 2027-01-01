// Writes the themes with eight colors into kt-eight-colors.css, so that src/eight-colors.ts is the only place for them.
import { eightRules } from '../eight-colors';

export const eightColorsPlugin = {
  name: 'eight-colors',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    return /kt-eight-colors\.css(?:$|\?)/.test(id) ? { code: code.replace('/* %EIGHT_COLORS% */', eightRules()), map: null } : undefined;
  },
};
