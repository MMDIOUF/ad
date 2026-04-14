import apiClient from "./config";

export const accountSecurityService = {
  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message?: string }> {
    return apiClient<{ success: boolean; message?: string }>("/auth/password/change", {
      method: "POST",
      body: { currentPassword, newPassword },
    });
  },

  async toggleEnhancedProtection(enabled: boolean): Promise<{ success: boolean; mfaEnabled: boolean; message?: string }> {
    return apiClient<{ success: boolean; mfaEnabled: boolean; message?: string }>("/auth/mfa/toggle", {
      method: "POST",
      body: { enabled },
    });
  },
};

export default accountSecurityService;
