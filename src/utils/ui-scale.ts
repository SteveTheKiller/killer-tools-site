// App.vue draws the page at 85% from 766px wide up and publishes the factor as
// --ui-scale. getBoundingClientRect, clientX and innerHeight keep answering in
// screen pixels, while style.left, scrollLeft and offsetWidth are page pixels, so
// script that carries a value from the first kind to the second converts it here.

/** The scale the page is drawn at: 0.85 on desktop screens, 1 on phones. */
export function uiScale(): number {
  const scale = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-scale'));
  return scale > 0 ? scale : 1;
}

/** Screen pixels to page pixels. */
export function toPagePx(screenPx: number): number {
  return screenPx / uiScale();
}

/** An element's on-screen box, in page pixels. */
export function pageRect(el: Element) {
  const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
  const scale = uiScale();
  return {
    left: left / scale,
    top: top / scale,
    right: right / scale,
    bottom: bottom / scale,
    width: width / scale,
    height: height / scale,
  };
}
