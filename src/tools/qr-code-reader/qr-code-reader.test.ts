import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

// Every reason the QR reader's engine can give. A reason without a text would show its bare key on the page.
const REASONS = [
  'PlainHttp',
  'UnusualPort',
  'RawIp',
  'UserInfo',
  'InternationalHost',
  'MixedScripts',
  'DeepSubdomains',
  'Shortener',
  'DirectDownload',
  'EmbeddedDestination',
  'HiddenCharacters',
  'DisguisedDownload',
  'UnsupportedScheme',
  'InvalidAddress',
];

describe('the reasons of the QR code reader', () => {
  it.each(readdirSync('locales').filter(file => file.endsWith('.yml')))('each have a text in %s', (file) => {
    const warnings = parse(readFileSync(`locales/${file}`, 'utf8')).tools['qrcode-reader'].warnings;
    expect(REASONS.filter(reason => !warnings[reason]?.trim())).toEqual([]);
    // The words are KillerShot's, which names itself in this one
    expect(warnings.UnsupportedScheme).not.toContain('Killer');
  });
});
