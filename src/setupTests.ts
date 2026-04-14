// Configuration de base pour les tests
import { expect, afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import * as matchers from '@testing-library/jest-dom/matchers';

// Étend les matchers de Jest avec ceux de Testing Library
expect.extend(matchers);

// Nettoie le DOM après chaque test
afterEach(() => {
  cleanup();
});

// Configuration des mocks globaux
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock pour les API navigateur couramment utilisées
Object.defineProperty(window, 'scrollTo', {
  value: vi.fn(),
  writable: true,
});

// Configuration pour les tests de composants avec des transitions
const noop = () => {};
Object.defineProperty(window, 'requestAnimationFrame', {
  value: (callback: FrameRequestCallback) => setTimeout(callback, 0),
});

// Configuration pour les tests de composants avec des animations
const originalGetComputedStyle = window.getComputedStyle;
window.getComputedStyle = (elt) => originalGetComputedStyle(elt);

// Configuration pour les tests de composants avec des dates
const originalDate = global.Date;
// @ts-ignore
global.Date = class extends Date {
  constructor() {
    super();
    return new originalDate('2023-01-01');
  }
};

// Configuration pour les tests de composants avec des timers
const originalSetTimeout = global.setTimeout;
const originalClearTimeout = global.clearTimeout;

// @ts-ignore
global.setTimeout = ((callback: TimerHandler, delay?: number) => {
  return originalSetTimeout(callback, delay || 0);
}) as typeof setTimeout;

global.clearTimeout = (timeoutId) => {
  if (timeoutId) {
    originalClearTimeout(timeoutId);
  }
};
