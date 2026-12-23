import { afterEach, describe, expect, it } from 'vitest';
import { pageRect, toPagePx, uiScale } from './ui-scale';

describe('ui-scale', () => {
  const root = document.documentElement;

  afterEach(() => root.style.removeProperty('--ui-scale'));

  it('leaves pixels alone when the page has no scale', () => {
    expect(uiScale()).toBe(1);
    expect(toPagePx(340)).toBe(340);
  });

  it('converts screen pixels to page pixels at the page scale', () => {
    root.style.setProperty('--ui-scale', '0.85');

    expect(uiScale()).toBe(0.85);
    expect(toPagePx(340)).toBeCloseTo(400);
  });

  it('gives an element box in page pixels', () => {
    root.style.setProperty('--ui-scale', '0.85');
    const el = document.createElement('div');
    el.getBoundingClientRect = () => new DOMRect(85, 170, 340, 51);

    const box = pageRect(el);

    expect(box.left).toBeCloseTo(100);
    expect(box.top).toBeCloseTo(200);
    expect(box.right).toBeCloseTo(500);
    expect(box.bottom).toBeCloseTo(260);
    expect(box.width).toBeCloseTo(400);
    expect(box.height).toBeCloseTo(60);
  });
});
