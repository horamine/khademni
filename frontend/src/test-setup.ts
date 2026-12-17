import { vi } from 'vitest';

// The first test of a file renders its components cold: on a busy machine or in CI it can take more
// than the default 5 s and fail at random. A wide margin for every test, not a slower app.
vi.setConfig({ testTimeout: 20000 });

// Browser APIs that jsdom does not provide, used by the app at startup.

// ThemeService reads the system theme (prefers-color-scheme) when none is saved.
if (!window.matchMedia) {
  window.matchMedia = (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  });
}
