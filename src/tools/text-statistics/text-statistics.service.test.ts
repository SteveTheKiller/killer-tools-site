import { describe, expect, it } from 'vitest';
import { getStringSizeInBytes, getTextStatistics } from './text-statistics.service';

describe('text-statistics', () => {
  describe('getTextStatistics', () => {
    it('should count an emoji as one character', () => {
      expect(getTextStatistics('Café 🚀\nLine 2').charCount).toEqual(13);
      expect(getTextStatistics('a\r\né').charCount).toEqual(4);
      expect(getTextStatistics('').charCount).toEqual(0);
    });
  });

  it.each([['', 0], ['\n', 0], [' a ', 1], ['one two\n', 2], ['a  b\n\nc', 3]])('counts the words of %j', (text, words) => {
    expect(getTextStatistics(text).wordCount).toBe(words);
  });

  describe('getStringSizeInBytes', () => {
    it('should return the size of a string in bytes', () => {
      expect(getStringSizeInBytes('')).toEqual(0);
      expect(getStringSizeInBytes('a')).toEqual(1);
      expect(getStringSizeInBytes('aa')).toEqual(2);
      expect(getStringSizeInBytes('😀')).toEqual(4);
      expect(getStringSizeInBytes('aaaaaaaaaa')).toEqual(10);
    });
  });
});
