import { http, HttpResponse, passthrough } from 'msw';
import { API_URL } from '@/config/constants';
import { projectHandlers } from './projectHandlers';

// Données de test
const mockUser = {
  id: '1',
  email: 'admin@example.com',
  fullName: 'Admin User',
  role: 'Admin',
  status: 'active',
  lastLogin: new Date().toISOString(),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export const handlers = [
  // Endpoint de connexion
  http.post(`${API_URL}/auth/login`, async ({ request }) => {
    // Simuler un délai
    await new Promise(resolve => setTimeout(resolve, 150));
    
    return HttpResponse.json({
      user: mockUser,
      token: 'mock-jwt-token',
    });
  }),

  // Endpoint de déconnexion
  http.post(`${API_URL}/auth/logout`, async () => {
    // Simuler un délai
    await new Promise(resolve => setTimeout(resolve, 150));
    
    return HttpResponse.json({ success: true });
  }),

  // Endpoint de profil utilisateur
  http.get(`${API_URL}/auth/me`, async ({ request }) => {
    const authHeader = request.headers.get('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        { message: 'Non autorisé' },
        { status: 401 }
      );
    }

    // Simuler un délai
    await new Promise(resolve => setTimeout(resolve, 150));
    
    return HttpResponse.json({
      user: mockUser,
    });
  }),

  // Endpoint de rafraîchissement de token
  http.post(`${API_URL}/auth/refresh-token`, async () => {
    // Simuler un délai
    await new Promise(resolve => setTimeout(resolve, 150));
    
    return HttpResponse.json({
      token: 'new-mock-jwt-token',
    });
  }),

  // Bypass des routes biométriques / QR vers le vrai backend
  http.post('/api/auth/face/enroll', () => passthrough()),
  http.post('/api/auth/face/login-or-onboard', () => passthrough()),
  http.post('/api/auth/qr/enroll', () => passthrough()),
  http.post('/api/auth/qr/login-or-onboard', () => passthrough()),
  http.get('/api/auth/my-qr', () => passthrough()),
  http.post('/api/auth/generate-qr', () => passthrough()),
  http.post('/api/auth/send-qr-email', () => passthrough()),
  http.get('/api/users/me', () => passthrough()),

  // Projets (création, upload, import)
  ...projectHandlers,
];
