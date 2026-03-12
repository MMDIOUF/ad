// @ts-nocheck
import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

// Configuration du worker MSW pour le navigateur
const worker = setupWorker(...handlers);

// Fonction pour démarrer le worker MSW
const startWorker = async () => {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true') {
    await worker.start({
      onUnhandledRequest: 'bypass',
    });
  }
};

// Fonction pour arrêter le worker MSW
const stopWorker = () => {
  if (import.meta.env.DEV) {
    worker.stop();
  }
};

export { worker, startWorker, stopWorker };
