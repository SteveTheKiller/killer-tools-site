import { describe, expect, it } from 'vitest';
import { isChangedAfterLastSignature } from './pdf-signature-checker.service';

const bytes = (text: string) => new TextEncoder().encode(text);

describe('isChangedAfterLastSignature', () => {
  const signed = '%PDF-1.7 /ByteRange [0 10 30 25] and so on until here..';

  it('accepts a PDF that ends where its signature does', () => {
    expect(signed).toHaveLength(55);
    expect(isChangedAfterLastSignature(bytes(signed))).toBe(false);
  });

  it('notices anything added after it', () => {
    expect(isChangedAfterLastSignature(bytes(`${signed} 5 0 obj`))).toBe(true);
  });

  it('goes by the signature that reaches furthest', () => {
    expect(isChangedAfterLastSignature(bytes('%PDF-1.7 /ByteRange[0 10 20 60] /ByteRange [ 0 10  20 30 ]'.padEnd(80, '.')))).toBe(false);
  });

  it('reads bytes above 127 as one each', () => {
    expect(isChangedAfterLastSignature(new Uint8Array([...bytes(signed.slice(0, -2)), 0xE2, 0xFF]))).toBe(false);
  });
});
