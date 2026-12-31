// The tooltips of the whole site: one element at the end of the page, which shows the data-tip of whatever is under the mouse
// or reached with the keyboard. It lies over everything, no pane cuts it off, and it leaves a button's own layers alone.
// data-tip-side says where it goes: below, or above, left or right.

const GAP = 6;
const MARGIN = 4;

/** A browser's own tooltips can't be styled and look like a stray black bar, so every title becomes a data-tip. */
function takeTitles() {
  document.querySelectorAll<HTMLElement>('[title]').forEach((element) => {
    const title = element.getAttribute('title');
    if (!title) {
      return;
    }
    element.removeAttribute('title');
    // The labels of a dropdown can be read already, and a tooltip would lie over its open menu
    if (!element.closest('.n-base-selection, .n-base-select-menu')) {
      element.dataset.tip = title;
    }
  });
}

export function showTips() {
  takeTitles();
  new MutationObserver(takeTitles).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['title'] });

  const tip = document.body.appendChild(document.createElement('div'));
  tip.className = 'kt-tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  let owner: HTMLElement | null = null;

  function place() {
    // A button whose menu is open has none, because the menu would lie under it
    const text = owner?.isConnected && owner.getAttribute('aria-expanded') !== 'true' && !owner.querySelector('[aria-expanded="true"]') ? owner.dataset.tip : '';
    tip.hidden = !text;
    if (!owner || !text) {
      return;
    }
    tip.textContent = text;
    const at = owner.getBoundingClientRect();
    const { width, height } = tip.getBoundingClientRect();
    const [wide, high] = [document.documentElement.clientWidth, window.innerHeight];
    const side = owner.dataset.tipSide;
    let left = at.left + (at.width - width) / 2;
    let top = at.bottom + GAP;
    if (side === 'left' || side === 'right') {
      top = at.top + (at.height - height) / 2;
      left = side === 'left' ? at.left - GAP - width : at.right + GAP;
      // No room on its side: the other one
      if (left < MARGIN || left + width > wide - MARGIN) {
        left = side === 'left' ? at.right + GAP : at.left - GAP - width;
      }
    }
    else if ((side === 'top' && at.top - GAP - height >= MARGIN) || (top + height > high - MARGIN && at.top > high - at.bottom)) {
      top = at.top - GAP - height;
    }
    // Whole pixels keep its letters sharp
    tip.style.left = `${Math.round(Math.max(MARGIN, Math.min(left, wide - MARGIN - width)))}px`;
    tip.style.top = `${Math.round(Math.max(MARGIN, Math.min(top, high - MARGIN - height)))}px`;
  }

  // "Copy" becomes "Copied!", or a menu opens
  const changes = new MutationObserver(place);
  function show(element: HTMLElement | null) {
    if (element === owner) {
      return;
    }
    changes.disconnect();
    owner = element;
    if (owner) {
      changes.observe(owner, { attributes: true, subtree: true, attributeFilter: ['data-tip', 'aria-expanded'] });
    }
    place();
  }
  const tipOf = (target: EventTarget | null) => target instanceof Element ? target.closest<HTMLElement>('[data-tip]') : null;

  // A finger has no hover, and a tooltip would stay after a tap
  document.addEventListener('pointerover', event => event.pointerType === 'mouse' && show(tipOf(event.target)));
  document.documentElement.addEventListener('pointerleave', () => show(null));
  document.addEventListener('focusin', (event) => {
    if ((event.target as Element).matches(':focus-visible') && !(event.target as Element).matches('input, textarea, [contenteditable]')) {
      show(tipOf(event.target));
    }
  });
  // The search field loses the focus when a copy button is clicked, and that button's tooltip stays
  document.addEventListener('focusout', event => tipOf(event.target) === owner && show(null));
  document.addEventListener('keydown', event => event.key === 'Escape' && show(null));
  document.addEventListener('scroll', () => show(null), { capture: true, passive: true });
}
