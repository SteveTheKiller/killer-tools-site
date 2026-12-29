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
