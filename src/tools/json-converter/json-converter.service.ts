import { stringify as stringifyToml } from 'iarna-toml-esm';
import { parseJson } from '../../utils/exactJson';
import { stringifyYaml } from '../yaml-viewer/yaml-models';

export function convertJson(text: string, to: 'yaml' | 'toml') {
  const value = parseJson(text);
  return to === 'yaml' ? stringifyYaml(value) : [stringifyToml(value)].flat().join('\n').trim();
}
