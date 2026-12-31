import { readdirSync, readFileSync } from 'node:fs';
import { parse } from '@vue/compiler-sfc';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ErrorText from './ErrorText.vue';

// Error texts in the tools' templates are told by what they show: {{ t('....invalidJson') }}, {{ whoisError }}, {{ validation.message }}.
const ERROR = /invalid|error|validation\.message|\.fail\b|permissionBlocked|notSupported/i;
// notInApp is the camera page's whole message, which has a crossed out camera of its own.
const NOT_AN_ERROR = /errorCorrection|errorless|windows-error-codes|isError \? ''|notInApp/i;

interface Node { type: number, tag?: string, props?: any[], children?: Node[], content?: any, branches?: Node[], loc: { start: { line: number }, source: string } }

function errorTexts(file: string) {
  const { descriptor } = parse(readFileSync(file, 'utf8'), { filename: file });
  const found: { where: string, icon: boolean }[] = [];
  const add = (node: Node, icon: boolean) => found.push({ where: `${file}:${node.loc.start.line} ${node.loc.source.split('\n')[0].trim()}`, icon });
  const holds = (node: Node, tag: string): boolean => node.tag === tag || (node.children ?? []).some(child => holds(child, tag));

  const visit = (node: Node, icon: boolean) => {
    const classes: string = node.props?.find(prop => prop.name === 'class')?.value?.content ?? '';
    // c-alert has an icon of its own. A terminal's title bar only names the box.
    // In an alert, one icon stands for the whole box.
    const marked = icon || node.tag === 'ErrorText' || node.tag === 'c-alert' || (classes.includes('kt-alert-error') && holds(node, 'ErrorText'));
    if (classes.includes('kt-terminal-bar-title')) {
      return;
    }
    if (classes.includes('kt-alert-error')) {
      add(node, holds(node, 'ErrorText'));
    }
    const shown: string = node.type === 5 ? node.loc.source : '';
    if (ERROR.test(shown) && !NOT_AN_ERROR.test(shown)) {
      add(node, marked);
    }
    node.children?.forEach(child => visit(child, marked));
  };
  if (descriptor.template?.ast) {
    visit(descriptor.template.ast as unknown as Node, false);
  }
  return found;
}

const files = ['src/tools', 'src/ui', 'src/components'].flatMap(folder => (readdirSync(folder, { recursive: true }) as string[]).filter(file => file.endsWith('.vue')).map(file => `${folder}/${file.replace(/\\/g, '/')}`));

describe('error texts', () => {
  it('shows an icon before the text', () => {
    const wrapper = mount(ErrorText, { slots: { default: 'Invalid JSON' } });
    expect(wrapper.element.firstElementChild?.className).toBe('kt-icon');
    expect(wrapper.text()).toBe('Invalid JSON');
  });

  it('gives an icon without a text a name', () => {
    const wrapper = mount(ErrorText, { props: { name: 'Invalid hex format.' } });
    expect(wrapper.attributes()).toMatchObject({ 'role': 'img', 'aria-label': 'Invalid hex format.', 'title': 'Invalid hex format.' });
  });

  it('no tool shows an error without the icon', () => {
    const found = files.flatMap(errorTexts);
    expect(found.length).toBeGreaterThan(30);
    expect(found.filter(({ icon }) => !icon).map(({ where }) => where)).toEqual([]);
  });
});
