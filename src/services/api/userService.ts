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

export interface GetMeResponse extends User {}

export interface UpdateMeData {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  department?: string;
  position?: string;
}

export interface GetAllUsersParams {
  page?: number;
  limit?: number;
  role?: string;
  status?: string;
  search?: string;
}

export const userService = {
  // ── Profil de l'utilisateur connecté ──────────────────────────────────────

  /** Récupère le profil complet de l'utilisateur connecté. */
  async getMe(): Promise<GetMeResponse> {
    return apiClient<GetMeResponse>('/users/me');
  },

  /** Met à jour le profil de l'utilisateur connecté. */
  async updateMe(data: UpdateMeData): Promise<GetMeResponse> {
    return apiClient<GetMeResponse>('/users/me', {
      method: 'PUT',
      body: data,
    });
  },

  /** Change le mot de passe de l'utilisateur connecté. */
  async updatePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message?: string }> {
    return apiClient<{ success: boolean; message?: string }>('/users/me/password', {
      method: 'PUT',
      body: { currentPassword, newPassword },
    });
  },

  // ── Admin — liste des utilisateurs ────────────────────────────────────────

  /** Récupère la liste paginée de tous les utilisateurs (admin only). */
  async getAllUsers(params?: GetAllUsersParams): Promise<User[]> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.role) qs.set('role', params.role);
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return apiClient<User[]>(`/users${query}`);
  },

  /** Change le rôle d'un utilisateur (DGAP-DIR only). */
  async updateUserRole(userId: string, role: UserRole): Promise<User> {
    return apiClient<User>(`/users/${userId}/role`, {
      method: 'PUT',
      body: { role },
    });
  },

  /** Active ou désactive un compte utilisateur (admin only). */
  async toggleUserStatus(userId: string): Promise<User> {
    return apiClient<User>(`/users/${userId}/status`, {
      method: 'PUT',
    });
  },

  // ── Méthodes existantes ────────────────────────────────────────────────────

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
