import { describe, expect, it } from 'vitest';
import { getCharsetLength, getPasswordCrackTimeEstimation } from './password-strength-analyser.service';

describe('password-strength-analyser-and-crack-time-estimation', () => {
  describe('getPasswordCrackTimeEstimation', () => {
    it.each(['Secret123!', 'P@ssw0rd123!', 'password', 'Password1', 'Welcome2026!', 'Qwerty123', '12345678901234567890', 'aaaaaaaaaaaaaaaaaaaa', 'abcdefghijklmnop', 'Adm1n!!', 'letmein'])('the well-known password %s is weak', (password) => {
      const { score, crackDurationFormatted } = getPasswordCrackTimeEstimation({ password });
      expect(score).toBeLessThan(0.25);
      expect(crackDurationFormatted).toBe('Instantly');
    });

    it.each(['correct horse battery staple', 'xK9#mQ2$vL7!', 'Secret-garden-lamp-47', '9f86d081884c7d65'])('the password %s keeps its full strength', (password) => {
      expect(getPasswordCrackTimeEstimation({ password }).entropy).toBe(Math.log2(getCharsetLength({ password })) * password.length);
    });

    // Past 2^53 seconds a remainder would be made up.
    it.each([
      [1.5001, '1 millennium, 5 centuries'],
      [1_234_567.8, '1,230,000 millennia'],
      [5.00641650247645e51, '5.01 × 10^51 millennia'],
      [9.999e12, '1 × 10^13 millennia'],
    ])('%d millennia are shown as %s', (millennia, shown) => {
      const { crackDurationFormatted } = getPasswordCrackTimeEstimation({ password: 'ab', guessesPerSecond: 26 * 26 / (millennia * 31_536_000_000) });
      expect(crackDurationFormatted).toBe(shown);
    });

    it('the time of a real password keeps its two units, and an endless one says so', () => {
      expect(getPasswordCrackTimeEstimation({ password: 'Kv7#Lq2$wZ9!' }).crackDurationFormatted).toBe('15,091 millennia, 3 centuries');
      expect(getPasswordCrackTimeEstimation({ password: 'x'.repeat(9) + 'Q'.repeat(700) }).crackDurationFormatted).toBe('more than 10^100 millennia');
    });

    it('an empty password has no strength', () => {
      expect(getPasswordCrackTimeEstimation({ password: '' }).entropy).toBe(0);
    });
  });

  describe('getCharsetLength', () => {
    describe('computes the charset length of a given password', () => {
      it('the charset length is 26 when the password is only lowercase characters', () => {
        expect(getCharsetLength({ password: 'abcdefghijklmnopqrstuvwxyz' })).toBe(26);
      });
      it('the charset length is 26 when the password is only uppercase characters', () => {
        expect(getCharsetLength({ password: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' })).toBe(26);
      });
      it('the charset length is 10 when the password is only digits', () => {
        expect(getCharsetLength({ password: '0123456789' })).toBe(10);
      });
      it('the charset length is 32 when the password is only special characters', () => {
        expect(getCharsetLength({ password: '-_(' })).toBe(32);
      });
      it('the charset length is 0 when the password is empty', () => {
        expect(getCharsetLength({ password: '' })).toBe(0);
      });

      it('the charset length is 36 when the password is lowercase characters and digits', () => {
        expect(getCharsetLength({ password: 'abcdefghijklmnopqrstuvwxyz0123456789' })).toBe(36);
      });
      it('the charset length is 95 when the password is lowercase characters, uppercase characters, digits and special characters', () => {
        expect(getCharsetLength({ password: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_(' })).toBe(94);
      });
    });
  });
});
