import apiClient from './config';
import { mockUserService } from './mockUserService';

// Déterminer si nous sommes en environnement de développement
const IS_DEV = import.meta.env.DEV || window.location.hostname === 'localhost';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'Super Admin' | 'Admin' | 'Superviseur' | 'TA';
  status: 'active' | 'inactive' | 'pending';
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
  phoneNumber?: string;
  department?: string;
  position?: string;
}

export interface CreateUserData {
  email: string;
  password: string;
  fullName: string;
  role: 'Admin' | 'Superviseur' | 'TA';
  phoneNumber?: string;
  department?: string;
  position?: string;
}

export interface UpdateUserData {
  email?: string;
  fullName?: string;
  role?: 'Admin' | 'Superviseur' | 'TA';
  status?: 'active' | 'inactive' | 'pending';
  phoneNumber?: string;
  department?: string;
  position?: string;
}

export const userService = {
  // Récupérer tous les utilisateurs (pour les administrateurs)
  async getUsers(): Promise<User[]> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockUserService.getUsers();
    }
    return apiClient<User[]>('/users');
  },

  // Récupérer un utilisateur par son ID
  async getUserById(userId: string): Promise<User> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockUserService.getUserById(userId);
    }
    return apiClient<User>(`/users/${userId}`);
  },

  // Créer un nouvel utilisateur
  async createUser(userData: CreateUserData): Promise<User> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockUserService.createUser(userData);
    }
    return apiClient<User>('/users', {
      method: 'POST',
      body: userData,
    });
  },

  // Mettre à jour un utilisateur
  async updateUser(userId: string, userData: UpdateUserData): Promise<User> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockUserService.updateUser(userId, userData);
    }
    return apiClient<User>(`/users/${userId}`, {
      method: 'PUT',
      body: userData,
    });
  },

  // Supprimer un utilisateur
  async deleteUser(userId: string): Promise<void> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockUserService.deleteUser(userId);
    }
    return apiClient(`/users/${userId}`, {
      method: 'DELETE',
    });
  },

  // Changer le statut d'un utilisateur (actif/inactif)
  async updateUserStatus(userId: string, status: 'active' | 'inactive'): Promise<User> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockUserService.updateUserStatus(userId, status);
    }
    return apiClient<User>(`/users/${userId}/status`, {
      method: 'PATCH',
      body: { status },
    });
  },

  // Réinitialiser le mot de passe d'un utilisateur
  async resetUserPassword(userId: string, newPassword: string): Promise<void> {
    // Cette fonctionnalité n'est pas implémentée dans le mock, nous simulons une réponse
    if (IS_DEV) {
      return Promise.resolve();
    }
    return apiClient(`/users/${userId}/reset-password`, {
      method: 'POST',
      body: { newPassword },
    });
  },

  // Récupérer les utilisateurs par rôle
  async getUsersByRole(role: string): Promise<User[]> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockUserService.getUsersByRole(role);
    }
    return apiClient<User[]>(`/users/role/${role}`);
  },

  // Rechercher des utilisateurs
  async searchUsers(query: string): Promise<User[]> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockUserService.searchUsers(query);
    }
    return apiClient<User[]>(`/users/search?q=${encodeURIComponent(query)}`);
  },
  
  // Changer le rôle d'un utilisateur (fonction spécifique pour l'assignation des rôles)
  async changeUserRole(userId: string, newRole: string): Promise<User> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockUserService.changeUserRole(userId, newRole);
    }
    // En production, cette fonctionnalité serait implémentée avec une API dédiée
    return apiClient<User>(`/users/${userId}/role`, {
      method: 'PATCH',
      body: { role: newRole },
    });
  }
};

export default userService;
