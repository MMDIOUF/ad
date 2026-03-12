// @ts-nocheck
// Exportation des mocks et utilitaires
export * from './handlers';

export const initMocks = async () => {
  if (import.meta.env.DEV) {
    if (typeof window === 'undefined') {
      // Configuration pour les tests côté serveur (SSR)
      const { startServer } = await import('./server');
      startServer();
    } else {
      // Configuration pour le navigateur
      const { startWorker } = await import('./browser');
      await startWorker();
    }
  }
};

// Exporter une fonction pour réinitialiser tous les handlers
export const resetHandlers = () => {
  if (import.meta.env.DEV) {
    if (typeof window === 'undefined') {
      const { resetHandlers: resetServerHandlers } = require('./server');
      resetServerHandlers();
    } else {
      const { worker } = require('./browser');
      worker.resetHandlers();
    }
  }
};

// Exporter une fonction pour restaurer les handlers par défaut
export const restoreHandlers = () => {
  if (import.meta.env.DEV) {
    if (typeof window === 'undefined') {
      const { restoreHandlers: restoreServerHandlers } = require('./server');
      restoreServerHandlers();
    } else {
      const { worker } = require('./browser');
      worker.restoreHandlers();
    }
  }
};
