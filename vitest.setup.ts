// jsdom has no ResizeObserver. Exposure, which a first visit gets, follows the size of its bars with one.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
