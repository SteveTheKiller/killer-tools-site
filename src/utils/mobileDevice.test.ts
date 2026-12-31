import { afterEach, describe, expect, it, vi } from 'vitest';
import { isMobileDevice } from './mobileDevice';

const WEBKIT = 'AppleWebKit/537.36 (KHTML, like Gecko)';

function device(agent: string, { touch = 0, finger = false, app = false } = {}) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(agent);
  Object.defineProperty(navigator, 'maxTouchPoints', { value: touch, configurable: true });
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: finger && query === '(hover: none) and (pointer: coarse)' }));
  return isMobileDevice(app);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('isMobileDevice', () => {
  it.each([
    ['an Android phone', `Mozilla/5.0 (Linux; Android 10; K) ${WEBKIT} Chrome/150.0.0.0 Mobile Safari/537.36`, { touch: 5, finger: true }],
    ['an Android tablet', `Mozilla/5.0 (Linux; Android 15; SM-X910) ${WEBKIT} Chrome/150.0.0.0 Safari/537.36`, { touch: 5, finger: true }],
    // Chrome asks for desktop pages on large tablets
    ['an Android tablet that asks for desktop pages', `Mozilla/5.0 (X11; Linux x86_64) ${WEBKIT} Chrome/150.0.0.0 Safari/537.36`, { touch: 5, finger: true }],
    ['an iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1', { touch: 5, finger: true }],
    ['an iPad, which says it is a Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15', { touch: 5, finger: true }],
    ['the Android app', 'anything', { app: true }],
  ])('is true for %s', (_name, agent, more) => {
    expect(device(agent, more)).toBe(true);
  });

  it.each([
    ['a Windows PC', `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${WEBKIT} Chrome/150.0.0.0 Safari/537.36`, {}],
    ['a Windows tablet', `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${WEBKIT} Chrome/150.0.0.0 Safari/537.36`, { touch: 10, finger: true }],
    ['a Linux PC', 'Mozilla/5.0 (X11; Linux x86_64; rv:148.0) Gecko/20100101 Firefox/148.0', {}],
    ['a Linux laptop with a touch screen', 'Mozilla/5.0 (X11; Linux x86_64; rv:148.0) Gecko/20100101 Firefox/148.0', { touch: 10 }],
    ['a Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15', {}],
  ])('is false for %s', (_name, agent, more) => {
    expect(device(agent, more)).toBe(false);
  });
});
