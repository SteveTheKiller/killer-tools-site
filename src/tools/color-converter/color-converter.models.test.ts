import { describe, expect, it } from 'vitest';
import { removeAlphaChannelWhenOpaque } from './color-converter.models';
import { parseColor } from './color-converter.service';

describe('color-converter models', () => {
  describe('removeAlphaChannelWhenOpaque', () => {
    it('remove alpha channel of an hex color when it is opaque (alpha = 1)', () => {
      expect(removeAlphaChannelWhenOpaque('#000000ff')).toBe('#000000');
      expect(removeAlphaChannelWhenOpaque('#ffffffFF')).toBe('#ffffff');
      expect(removeAlphaChannelWhenOpaque('#000000FE')).toBe('#000000FE');
      expect(removeAlphaChannelWhenOpaque('#00000000')).toBe('#00000000');
    });
  });
});

describe('color-converter service', () => {
  it('keeps every transparency that a hex color can hold', () => {
    for (let alpha = 0; alpha < 255; alpha++) {
      const hex = `#112233${alpha.toString(16).padStart(2, '0')}`;
      expect(parseColor(hex).toHex()).toBe(hex);
    }
    expect(parseColor('#112233ff').toHex()).toBe('#112233');
  });

  it('shows two decimals where they are exact, and three where they are not', () => {
    expect(parseColor('#11223380').toRgbString()).toBe('rgba(17, 34, 51, 0.5)');
    expect(parseColor('#11223344').toRgbString()).toBe('rgba(17, 34, 51, 0.267)');
    expect(parseColor('#1234').toHex()).toBe('#11223344');
  });

  it('reads everything else as before', () => {
    expect(parseColor('rgb(17 34 51 / 50%)').toHex()).toBe('#11223380');
    expect(parseColor('olive').toHex()).toBe('#808000');
    expect(parseColor('#12').isValid()).toBe(false);
  });
});
