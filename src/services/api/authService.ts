import apiClient from './config';
import { mockAuthService } from './mockAuthService';
import activityLogService from '@/services/activityLogService';

// Déterminer si nous sommes en environnement de développement
const IS_DEV = import.meta.env.DEV || window.location.hostname === 'localhost';

export interface LoginCredentials {
  identifier: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: 'Super Admin' | 'Admin' | 'Superviseur' | 'Téléopérateur' | 'Quality Control' | 'Chef de projet' | 'MSU' | 'Field' | 'DP/Scripting';
    lastLogin?: string;
    qrToken?: string;
  };
}

const USE_MOCK =
  import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true';

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      // Choix entre mocks et backend réel
      let response;

      if (USE_MOCK) {
        // Service d'authentification simulé (MSW / dev)
        response = await mockAuthService.login(credentials);
      } else {
        // API réelle (backend Node/Express + PostgreSQL)
        response = await apiClient<AuthResponse>('/auth/login', {
          method: 'POST',
          body: credentials,
          includeAuth: false,
        });
      }

      // Stocker les informations de l'utilisateur dans le localStorage ou sessionStorage
      if (credentials.rememberMe) {
        localStorage.setItem('authToken', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
      } else {
        sessionStorage.setItem('authToken', response.token);
        sessionStorage.setItem('user', JSON.stringify(response.user));
      }

      // Journaliser l'activité de connexion (persistance locale)
      try {
        if (response.user) {
          activityLogService.logLogin({
            id: response.user.id,
            fullName: response.user.fullName,
            email: response.user.email,
            role: response.user.role,
          });
        }
      } catch (error) {
        console.error('Erreur lors de la journalisation de connexion:', error);
      }

      // Faciliter l'accès aux services mock (tâches, commentaires)
      try {
        localStorage.setItem('currentUserId', response.user.id);
        localStorage.setItem('currentUserName', response.user.fullName || response.user.email);
      } catch {}
      
      // Enregistrer le log de connexion
      try {
        if (window.recordLoginActivity && response.user) {
          window.recordLoginActivity(
            response.user.id || 'unknown',
            response.user.fullName || response.user.email || 'Unknown User',
            response.user.role || 'unknown'
          );
        }
      } catch (error) {
        console.error('Erreur lors de l\'enregistrement du log de connexion:', error);
      }

      return response;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  },

  logout() {
    // Récupérer les informations utilisateur avant de les supprimer
    const currentUserStr = localStorage.getItem('user') || sessionStorage.getItem('user');
    
    if (currentUserStr) {
      try {
        const currentUser = JSON.parse(currentUserStr);
        
        // Enregistrer le log de déconnexion si la fonction est disponible
        if (window.recordLogoutActivity && currentUser) {
          window.recordLogoutActivity(
            currentUser.id || 'unknown',
            currentUser.fullName || currentUser.email || 'Unknown User',
            currentUser.role || 'unknown'
          );
        }
      } catch (error) {
        console.error('Erreur lors de l\'enregistrement du log de déconnexion:', error);
      }
    }
    
    // Journaliser l'activité de déconnexion AVANT suppression des infos
    try {
      if (currentUserStr) {
        const currentUser = JSON.parse(currentUserStr);
        if (currentUser) {
          activityLogService.logLogout({
            id: currentUser.id,
            fullName: currentUser.fullName,
            email: currentUser.email,
            role: currentUser.role,
          });
        }
      }
    } catch (error) {
      console.error('Erreur lors de la journalisation de déconnexion:', error);
    }

    // Supprimer les données d'authentification
    localStorage.removeItem('user');
    localStorage.removeItem('authToken');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('authToken');
  },

  getCurrentUser() {
    // Essayer de récupérer l'utilisateur depuis localStorage ou sessionStorage
    const userData = localStorage.getItem('user') || sessionStorage.getItem('user');
    return userData ? JSON.parse(userData) : null;
  },

  getAuthToken() {
    return localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
  },

  isAuthenticated(): boolean {
    return !!this.getAuthToken();
  },

  hasRole(requiredRole: string): boolean {
    const user = this.getCurrentUser();
    if (!user) return false;
    
    // Vérifier si l'utilisateur a le rôle requis
    return user.role === requiredRole;
  },

  async refreshToken(): Promise<{ token: string }> {
    return apiClient<{ token: string }>('/auth/refresh-token', {
      method: 'POST',
    });
  },

  async forgotPassword(email: string): Promise<void> {
    return apiClient('/auth/forgot-password', {
      method: 'POST',
      body: { email },
      includeAuth: false,
    });
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    return apiClient('/auth/reset-password', {
      method: 'POST',
      body: { token, newPassword },
      includeAuth: false,
    });
  },
};

export default authService;
