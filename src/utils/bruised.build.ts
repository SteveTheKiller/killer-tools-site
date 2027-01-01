// Writes Bruised's colors into kt-bruised.css, so that src/bruised.ts is the only place for them.
import { bruisedRules } from '../bruised';

export const bruisedPlugin = {
  name: 'bruised-colors',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    return /kt-bruised\.css(?:$|\?)/.test(id) ? { code: code.replace('/* %BRUISED_COLORS% */', bruisedRules()), map: null } : undefined;
  },
};
