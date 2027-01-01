// Writes Exposure's colors into kt-exposure.css, so that src/exposure.ts is the only place for them.
import { exposureRules } from '../exposure';

export const exposurePlugin = {
  name: 'exposure-colors',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    return /kt-exposure\.css(?:$|\?)/.test(id) ? { code: code.replace('/* %EXPOSURE_COLORS% */', exposureRules()), map: null } : undefined;
  },
};
