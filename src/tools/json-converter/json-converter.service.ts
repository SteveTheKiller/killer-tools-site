import { stringify as stringifyToml } from 'iarna-toml-esm';
import JSON5 from 'json5';
import { stringifyYaml } from '../yaml-viewer/yaml-models';

export function convertJson(text: string, to: 'yaml' | 'toml') {
  const value = JSON5.parse(text);
  return to === 'yaml' ? stringifyYaml(value) : [stringifyToml(value)].flat().join('\n').trim();
}
