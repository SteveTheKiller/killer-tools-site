import { Capacitor } from '@capacitor/core';

/** A phone or a tablet with Android or iOS, whatever its width. A narrow window on a PC isn't one. */
export function isMobileDevice(inApp = Capacitor.isNativePlatform()) {
  const agent = navigator.userAgent;
  return inApp
    || /Android|iPhone|iPad|iPod/.test(agent)
    // An iPad says it is a Mac, and no Mac has a touch screen
    || (agent.includes('Macintosh') && navigator.maxTouchPoints > 1)
    // A large Android tablet says it is a Linux PC. It is used with a finger only, unlike a laptop with a touch screen.
    || (/X11; Linux/.test(agent) && navigator.maxTouchPoints > 1 && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
}
