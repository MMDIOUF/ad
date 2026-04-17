import apiClient from './config';
import type { UserRole } from '@/types/auth';

export interface User {
  id: string;
  email: string;
  fullName: string;
  /** Rôle DGAP — utilise l'union complète définie dans auth.ts */
  role: UserRole;
  status: 'active' | 'inactive' | 'pending';
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
  phoneNumber?: string;
  department?: string;
  position?: string;
  /** Matricule professionnel DGAP généré automatiquement (ex: DGAP-TM-DIR-0042) */
  externalId?: string;
  /** Identifiant de connexion alternatif */
  loginId?: string;
}

export interface CreateUserData {
  email: string;
  password: string;
  fullName: string;
  /** Accepte tous les rôles DGAP définis dans UserRole */
  role: UserRole;
  phoneNumber?: string;
  department?: string;
  position?: string;
}

export interface UpdateUserData {
  email?: string;
  fullName?: string;
  /** Accepte tous les rôles DGAP définis dans UserRole */
  role?: UserRole;
  status?: 'active' | 'inactive' | 'pending';
  phoneNumber?: string;
  department?: string;
  position?: string;
}

export const userService = {
  // Récupérer tous les utilisateurs (pour les administrateurs)
  async getUsers(): Promise<User[]> {
    return apiClient<User[]>('/users');
  },

  // Récupérer un utilisateur par son ID
  async getUserById(userId: string): Promise<User> {
    return apiClient<User>(`/users/${userId}`);
  },

  // Créer un nouvel utilisateur
  async createUser(userData: CreateUserData): Promise<User> {
    return apiClient<User>('/users', {
      method: 'POST',
      body: userData,
    });
  },

  // Mettre à jour un utilisateur
  async updateUser(userId: string, userData: UpdateUserData): Promise<User> {
    return apiClient<User>(`/users/${userId}`, {
      method: 'PUT',
      body: userData,
    });
  },

  // Supprimer un utilisateur
  async deleteUser(userId: string): Promise<void> {
    return apiClient(`/users/${userId}`, {
      method: 'DELETE',
    });
  },

  // Changer le statut d'un utilisateur (actif/inactif)
  async updateUserStatus(userId: string, status: 'active' | 'inactive'): Promise<User> {
    return apiClient<User>(`/users/${userId}/status`, {
      method: 'PATCH',
      body: { status },
    });
  },

  // Réinitialiser le mot de passe d'un utilisateur
  async resetUserPassword(userId: string, newPassword: string): Promise<void> {
    return apiClient(`/users/${userId}/reset-password`, {
      method: 'POST',
      body: { newPassword },
    });
  },

  // Récupérer les utilisateurs par rôle
  async getUsersByRole(role: string): Promise<User[]> {
    return apiClient<User[]>(`/users/role/${role}`);
  },

  // Récupérer les utilisateurs assignables pour création mission DGAP
  async getAssignableUsers(): Promise<User[]> {
    return apiClient<User[]>(`/users/assignable`);
  },

  // Rechercher des utilisateurs
  async searchUsers(query: string): Promise<User[]> {
    return apiClient<User[]>(`/users/search?q=${encodeURIComponent(query)}`);
  },
  
  // Changer le rôle d'un utilisateur (fonction spécifique pour l'assignation des rôles)
  async changeUserRole(userId: string, newRole: string): Promise<User> {
    return apiClient<User>(`/users/${userId}/role`, {
      method: 'PATCH',
      body: { role: newRole },
    });
  }
};

export default userService;
