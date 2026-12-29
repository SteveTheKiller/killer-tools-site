import { describe, expect, it } from 'vitest';
import { convertCase } from './case-converter.models';

describe('case converter shared logic', () => {
  it('keeps the website formats available to other callers', () => {
    expect(convertCase('hello world')).toEqual(expect.arrayContaining([
      { label: 'Camelcase', value: 'helloWorld' },
      { label: 'Headercase', value: 'Hello-World' },
      { label: 'Snakecase', value: 'hello_world' },
      { label: 'Mockingcase', value: 'HeLlO WoRlD' },
    ]));
    expect(convertCase('hello world')).toHaveLength(14);
  });

  it('keeps digits and vowel signs', () => {
    const convert = (label: string, text: string) => convertCase(text).find(item => item.label === label)?.value;
    expect(convert('Camelcase', 'killerMCP_v2-scenarioTest')).toBe('killerMcpV2ScenarioTest');
    expect(convert('Snakecase', 'killerMCP_v2-scenarioTest')).toBe('killer_mcp_v2_scenario_test');
    expect(convert('Constantcase', 'sha256 file')).toBe('SHA256_FILE');
    expect(convert('Paramcase', '2024 report')).toBe('2024-report');
    expect(convert('Snakecase', 'हिन्दी पाठ')).toBe('हिन्दी_पाठ');
  });
});
