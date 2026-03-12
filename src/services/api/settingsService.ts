import apiClient from './config';

export interface AppSettings {
  // Paramètres généraux
  siteName: string;
  siteUrl: string;
  contactEmail: string;
  defaultLanguage: string;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  itemsPerPage: number;
  maintenanceMode: boolean;
  maintenanceMessage?: string;
  
  // Paramètres d'authentification
  allowRegistration: boolean;
  emailVerification: boolean;
  passwordResetEnabled: boolean;
  twoFactorAuth: boolean;
  sessionLifetime: number; // en minutes
  
  // Paramètres de notification
  notifications: {
    email: {
      enabled: boolean;
      fromEmail: string;
      fromName: string;
    };
    sms: {
      enabled: boolean;
      provider: string;
      fromNumber?: string;
    };
    push: {
      enabled: boolean;
      publicKey?: string;
    };
  };
  
  // Paramètres de stockage
  storage: {
    default: 'local' | 's3' | 'cloudinary';
    maxUploadSize: number; // en octets
    allowedFileTypes: string[];
  };
  
  // Paramètres de sécurité
  security: {
    passwordPolicy: {
      minLength: number;
      requireUppercase: boolean;
      requireLowercase: boolean;
      requireNumbers: boolean;
      requireSpecialChars: boolean;
    };
    loginAttempts: number;
    lockoutTime: number; // en minutes
    ipWhitelist: string[];
    enableCSP: boolean;
    enableHSTS: boolean;
  };
  
  // Paramètres API
  api: {
    enabled: boolean;
    throttle: {
      enabled: boolean;
      maxAttempts: number;
      decayMinutes: number;
    };
  };
  
  // Paramètres de journalisation
  logging: {
    enabled: boolean;
    level: 'error' | 'warning' | 'info' | 'debug';
    retentionDays: number;
  };
  
  // Paramètres de cache
  cache: {
    enabled: boolean;
    driver: 'file' | 'redis' | 'memcached';
    ttl: number; // en minutes
  };
  
  // Paramètres de tâches planifiées
  scheduler: {
    enabled: boolean;
    driver: 'database' | 'redis';
  };
  
  // Métadonnées
  updatedAt: string;
  updatedBy?: string;
}

export interface UpdateSettingsData extends Partial<AppSettings> {}

export const settingsService = {
  // Récupérer tous les paramètres
  async getSettings(): Promise<AppSettings> {
    return apiClient<AppSettings>('/settings');
  },

  // Mettre à jour les paramètres
  async updateSettings(settings: UpdateSettingsData): Promise<AppSettings> {
    return apiClient<AppSettings>('/settings', {
      method: 'PUT',
      body: settings,
    });
  },

  // Réinitialiser les paramètres par défaut
  async resetToDefaults(): Promise<AppSettings> {
    return apiClient<AppSettings>('/settings/reset', {
      method: 'POST',
    });
  },

  // Tester la configuration des e-mails
  async testEmailSettings(recipientEmail: string): Promise<{ success: boolean; message: string }> {
    return apiClient<{ success: boolean; message: string }>('/settings/test-email', {
      method: 'POST',
      body: { email: recipientEmail },
    });
  },

  // Tester la configuration des SMS
  async testSmsSettings(phoneNumber: string): Promise<{ success: boolean; message: string }> {
    return apiClient<{ success: boolean; message: string }>('/settings/test-sms', {
      method: 'POST',
      body: { phoneNumber },
    });
  },

  // Vérifier les mises à jour disponibles
  async checkForUpdates(): Promise<{
    updateAvailable: boolean;
    currentVersion: string;
    latestVersion: string;
    releaseNotes?: string;
    isSecurityUpdate: boolean;
  }> {
    return apiClient('/settings/check-updates');
  },

  // Sauvegarder les paramètres actuels
  async backupSettings(): Promise<{ downloadUrl: string }> {
    return apiClient<{ downloadUrl: string }>('/settings/backup', {
      method: 'POST',
    });
  },

  // Restaurer les paramètres à partir d'une sauvegarde
  async restoreSettings(backupFile: File): Promise<AppSettings> {
    const formData = new FormData();
    formData.append('backup', backupFile);

    return apiClient<AppSettings>('/settings/restore', {
      method: 'POST',
      body: formData,
      headers: {
        // Ne pas définir Content-Type pour FormData, le navigateur le fera automatiquement
      },
    });
  },

  // Récupérer l'historique des modifications des paramètres
  async getSettingsHistory(params?: { 
    limit?: number; 
    page?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<{
    history: Array<{
      id: string;
      changes: Record<string, { old: any; new: any }>;
      changedBy: {
        id: string;
        name: string;
        email: string;
      };
      changedAt: string;
    }>;
    total: number;
  }> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.append('sortOrder', params.sortOrder);

    return apiClient(`/settings/history?${queryParams.toString()}`);
  },

  // Restaurer une version précédente des paramètres
  async restoreSettingsVersion(versionId: string): Promise<AppSettings> {
    return apiClient<AppSettings>(`/settings/history/${versionId}/restore`, {
      method: 'POST',
    });
  },
};

export default settingsService;
