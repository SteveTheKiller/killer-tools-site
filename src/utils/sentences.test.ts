import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { sentences } from './sentences';

const setupTexts = (language: string): Record<string, string> => parse(readFileSync(`locales/${language}.yml`, 'utf8')).pages.setup;
const languages = readdirSync('locales').filter(file => file.endsWith('.yml')).map(file => file.slice(0, -4));
const english = setupTexts('en');

describe('sentences', () => {
  it('does not take the dot of a name for the end of a sentence', () => {
    expect(sentences('Gets .NET 10 if an app needs it. The .deb and .rpm do it. --quiet asks nothing.', 'en')).toEqual([
      'Gets .NET 10 if an app needs it.',
      'The .deb and .rpm do it.',
      '--quiet asks nothing.',
    ]);
  });

  it('splits text without spaces between its sentences', () => {
    expect(sentences('更新你已有的应用。不会动便携版。', 'zh')).toEqual(['更新你已有的应用。', '不会动便携版。']);
  });

  it('splits Thai at its periods and leaves them out, as Thai writes none', () => {
    expect(sentences('ติดตั้งแอปให้คุณ. ใช้ .NET 10 ได้. --quiet ไม่ถามอะไร. ใช้กับ KillerSetup.', 'th')).toEqual(['ติดตั้งแอปให้คุณ', 'ใช้ .NET 10 ได้', '--quiet ไม่ถามอะไร', 'ใช้กับ KillerSetup']);
  });

  it.each(languages)('gives the setup page the same lines in %s', (language) => {
    const texts = setupTexts(language);
    for (const key of ['winIntro', 'winNotes', 'whoBody', 'linuxIntro', 'linuxNote', 'unsignedNote', 'sourceBody', 'cliIntro', 'cliWindows', 'cliQuiet', 'cliEveryone', 'cliBody']) {
      expect(sentences(texts[key], language), key).toHaveLength(sentences(english[key], 'en').length);
    }
  });
});
