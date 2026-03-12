import apiClient from './config';
import { User, UserRole } from '@/types/auth';

export interface ProfileUpdateData {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
  avatar?: File;
  department?: string;
  position?: string;
  preferences?: {
    language?: string;
    theme?: 'light' | 'dark' | 'system';
    notifications?: {
      email?: boolean;
      push?: boolean;
      sms?: boolean;
    };
    timezone?: string;
    dateFormat?: string;
  };
}

export interface UploadAvatarResponse {
  avatarUrl: string;
  message: string;
}

export const profileService = {
  // Récupérer le profil de l'utilisateur connecté
  async getMyProfile(): Promise<User> {
    return apiClient<User>('/profile');
  },

  // Mettre à jour le profil de l'utilisateur connecté
  async updateProfile(profileData: ProfileUpdateData): Promise<User> {
    return apiClient<User>('/profile', {
      method: 'PUT',
      body: profileData,
    });
  },

  // Changer le mot de passe de l'utilisateur connecté
  async changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
    return apiClient<{ message: string }>('/profile/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    });
  },

  // Télécharger une nouvelle photo de profil
  async uploadAvatar(file: File): Promise<UploadAvatarResponse> {
    const formData = new FormData();
    formData.append('avatar', file);

    return apiClient<UploadAvatarResponse>('/profile/avatar', {
      method: 'POST',
      body: formData,
      headers: {
        // Ne pas définir Content-Type pour FormData, le navigateur le fera automatiquement
      },
    });
  },

  // Supprimer la photo de profil
  async deleteAvatar(): Promise<{ message: string }> {
    return apiClient<{ message: string }>('/profile/avatar', {
      method: 'DELETE',
    });
  },

  // Mettre à jour les préférences de l'utilisateur
  async updatePreferences(preferences: ProfileUpdateData['preferences']): Promise<User> {
    return apiClient<User>('/profile/preferences', {
      method: 'PATCH',
      body: { preferences },
    });
  },

  // Récupérer l'activité récente de l'utilisateur
  async getActivityLogs(params?: { limit?: number; page?: number }): Promise<{
    logs: Array<{
      id: string;
      action: string;
      description: string;
      ipAddress?: string;
      userAgent?: string;
      createdAt: string;
    }>;
    total: number;
  }> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.page) queryParams.append('page', params.page.toString());

    return apiClient(`/profile/activity-logs?${queryParams.toString()}`);
  },

  // Générer un nouveau jeton d'API
  async generateApiToken(name: string): Promise<{ token: string }> {
    return apiClient<{ token: string }>('/profile/api-tokens', {
      method: 'POST',
      body: { name },
    });
  },

  // Récupérer la liste des jetons d'API
  async getApiTokens(): Promise<Array<{
    id: string;
    name: string;
    lastUsedAt?: string;
    createdAt: string;
  }>> {
    return apiClient('/profile/api-tokens');
  },

  // Révoquer un jeton d'API
  async revokeApiToken(tokenId: string): Promise<{ message: string }> {
    return apiClient(`/profile/api-tokens/${tokenId}`, {
      method: 'DELETE',
    });
  },

  // Activer/désactiver les notifications
  async toggleNotificationSettings(settings: {
    email?: boolean;
    push?: boolean;
    sms?: boolean;
  }): Promise<User> {
    return apiClient<User>('/profile/notification-settings', {
      method: 'PATCH',
      body: { settings },
    });
  },

  // Exporter les données de l'utilisateur
  async exportData(): Promise<{ downloadUrl: string }> {
    return apiClient<{ downloadUrl: string }>('/profile/export-data', {
      method: 'POST',
    });
  },

  // Supprimer le compte utilisateur
  async deleteAccount(confirmation: string): Promise<{ message: string }> {
    return apiClient<{ message: string }>('/profile', {
      method: 'DELETE',
      body: { confirmation },
    });
  },
};

export default profileService;
