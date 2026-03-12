// Configuration pour les tests d'intégration
import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { expect } from 'vitest';

// Nettoyage après chaque test
afterEach(() => {
  cleanup();
});

// Configuration des mocks globaux
const noop = () => {};
Object.defineProperty(window, 'scrollTo', { value: noop, writable: true });

// Configuration pour les tests de composants avec des dates
const originalDate = global.Date;
// @ts-ignore
global.Date = class extends Date {
  constructor() {
    super();
    return new originalDate('2023-01-01');
  }
};

// Configuration pour les tests de composants avec des animations
const originalGetComputedStyle = window.getComputedStyle;
window.getComputedStyle = (elt) => originalGetComputedStyle(elt);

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
