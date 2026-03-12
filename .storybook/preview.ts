// @ts-nocheck
import type { Preview, Decorator } from '@storybook/react';
import { withThemeByClassName } from '@storybook/addon-themes';
import { withRouter } from 'storybook-addon-react-router-v6';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { handlers } from '../src/mocks/handlers';
import '../src/index.css';
import React from 'react';

// Création d'un client QueryClient pour les stories
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

// Décorateur pour QueryClientProvider
const withQueryProvider: Decorator = (Story) => (
  <QueryClientProvider client={queryClient}>
    <Story />
  </QueryClientProvider>
);

// Décorateur pour le thème
const withThemeProvider: Decorator = (Story) => (
  <div className="min-h-screen bg-background">
    <Story />
  </div>
);

// Configuration de la prévisualisation
const preview: Preview = {
  parameters: {
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    // Configuration des handlers MSW pour les requêtes API simulées
    msw: {
      handlers: [...handlers],
    },
  },
  // Décorateurs globaux pour toutes les stories
  decorators: [
    withQueryProvider,
    withThemeProvider,
    withRouter(),
    withThemeByClassName({
      themes: {
        light: '',
        dark: 'dark',
      },
      defaultTheme: 'light',
    }),
  ],
};

export default preview;
