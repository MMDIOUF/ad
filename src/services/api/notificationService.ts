import apiClient from './config';

export interface Notification {
  id: number;
  userId: number;
  type: 'quota_alert' | 'task_assigned' | 'mission_deadline' | 'validation_required' | 'system';
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface CreateNotificationData {
  userId: number | string;
  type: Notification['type'];
  title: string;
  message: string;
  link?: string;
}

export const notificationService = {
  // Récupérer toutes les notifications de l'utilisateur connecté (50 max, non lues en premier)
  async getAll(): Promise<Notification[]> {
    return apiClient<Notification[]>('/notifications');
  },

  // Nombre de notifications non lues
  async getUnreadCount(): Promise<{ count: number }> {
    return apiClient<{ count: number }>('/notifications/unread-count');
  },

  // Marquer une notification comme lue
  async markAsRead(id: number): Promise<Notification> {
    return apiClient<Notification>(`/notifications/${id}/read`, {
      method: 'PUT',
    });
  },

  // Tout marquer comme lu
  async markAllAsRead(): Promise<{ success: boolean }> {
    return apiClient<{ success: boolean }>('/notifications/read-all', {
      method: 'PUT',
    });
  },

  // Créer une notification (admin seulement)
  async create(data: CreateNotificationData): Promise<Notification> {
    return apiClient<Notification>('/notifications', {
      method: 'POST',
      body: data,
    });
  },

  // Supprimer une notification
  async deleteNotification(id: number): Promise<void> {
    return apiClient(`/notifications/${id}`, {
      method: 'DELETE',
    });
  },
};

export default notificationService;
