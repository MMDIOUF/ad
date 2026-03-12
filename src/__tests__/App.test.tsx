import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../App';

// Mock des composants de page pour les tests
vi.mock('@/pages/Login', () => ({
  default: () => <div>Login Page</div>
}));

vi.mock('@/pages/Calendar', () => ({
  default: () => <div>Calendar Page</div>
}));

// Configuration du client de requêtes pour les tests
const createTestQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
};

const renderWithProviders = (ui: React.ReactElement) => {
  const testQueryClient = createTestQueryClient();
  
  return render(
    <QueryClientProvider client={testQueryClient}>
      <BrowserRouter>
        {ui}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('App', () => {
  beforeEach(() => {
    // Réinitialiser tous les mocks avant chaque test
    vi.clearAllMocks();
  });

  it('affiche la page de connexion par défaut', () => {
    renderWithProviders(<App />);
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  // Ajoutez d'autres tests ici
});
