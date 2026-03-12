import apiClient from './config';

export interface Message {
  id: string;
  content: string;
  sender: {
    id: string;
    name: string;
    avatar?: string;
    role: string;
  };
  recipient: {
    id: string;
    name: string;
    avatar?: string;
    role: string;
  };
  subject?: string;
  isRead: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  parentMessageId?: string;
  replies?: Message[];
  attachments?: Attachment[];
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: string;
  size: number;
  uploadedAt: string;
}

export interface SendMessageData {
  recipientId: string;
  subject?: string;
  content: string;
  parentMessageId?: string;
}

export interface MessageFilterOptions {
  folder?: 'inbox' | 'sent' | 'archived' | 'trash';
  isRead?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: 'date' | 'subject' | 'sender' | 'recipient';
  sortOrder?: 'asc' | 'desc';
}

export interface MessagePaginationResult {
  messages: Message[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  unreadCount: number;
}

export const messageService = {
  // Récupérer les messages avec pagination et filtres
  async getMessages(filters: MessageFilterOptions = {}): Promise<MessagePaginationResult> {
    const queryParams = new URLSearchParams();
    
    // Ajouter les filtres aux paramètres de requête
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        queryParams.append(key, String(value));
      }
    });

    return apiClient<MessagePaginationResult>(`/messages?${queryParams.toString()}`);
  },

  // Récupérer un message par son ID
  async getMessageById(messageId: string): Promise<Message> {
    return apiClient<Message>(`/messages/${messageId}`);
  },

  // Envoyer un message
  async sendMessage(messageData: SendMessageData): Promise<Message> {
    return apiClient<Message>('/messages', {
      method: 'POST',
      body: messageData,
    });
  },

  // Répondre à un message
  async replyToMessage(messageId: string, content: string): Promise<Message> {
    return apiClient<Message>(`/messages/${messageId}/reply`, {
      method: 'POST',
      body: { content },
    });
  },

  // Marquer un message comme lu
  async markAsRead(messageId: string): Promise<Message> {
    return apiClient<Message>(`/messages/${messageId}/read`, {
      method: 'PATCH',
    });
  },

  // Marquer un message comme non lu
  async markAsUnread(messageId: string): Promise<Message> {
    return apiClient<Message>(`/messages/${messageId}/unread`, {
      method: 'PATCH',
    });
  },

  // Archiver un message
  async archiveMessage(messageId: string): Promise<Message> {
    return apiClient<Message>(`/messages/${messageId}/archive`, {
      method: 'PATCH',
    });
  },

  // Restaurer un message depuis la corbeille
  async restoreMessage(messageId: string): Promise<Message> {
    return apiClient<Message>(`/messages/${messageId}/restore`, {
      method: 'PATCH',
    });
  },

  // Déplacer un message vers la corbeille
  async moveToTrash(messageId: string): Promise<Message> {
    return apiClient<Message>(`/messages/${messageId}/trash`, {
      method: 'PATCH',
    });
  },

  // Supprimer définitivement un message
  async deleteMessage(messageId: string): Promise<void> {
    return apiClient(`/messages/${messageId}`, {
      method: 'DELETE',
    });
  },

  // Télécharger une pièce jointe
  async uploadAttachment(messageId: string, file: File): Promise<Attachment> {
    const formData = new FormData();
    formData.append('file', file);

    return apiClient<Attachment>(`/messages/${messageId}/attachments`, {
      method: 'POST',
      body: formData,
      headers: {
        // Ne pas définir Content-Type pour FormData, le navigateur le fera automatiquement
      },
    });
  },

  // Supprimer une pièce jointe
  async deleteAttachment(messageId: string, attachmentId: string): Promise<void> {
    return apiClient(`/messages/${messageId}/attachments/${attachmentId}`, {
      method: 'DELETE',
    });
  },

  // Récupérer le nombre de messages non lus
  async getUnreadCount(): Promise<{ count: number }> {
    return apiClient<{ count: number }>('/messages/unread-count');
  },

  // Marquer plusieurs messages comme lus
  async markMultipleAsRead(messageIds: string[]): Promise<void> {
    return apiClient('/messages/mark-read', {
      method: 'POST',
      body: { messageIds },
    });
  },

  // Supprimer plusieurs messages
  async deleteMultipleMessages(messageIds: string[]): Promise<void> {
    return apiClient('/messages/delete-multiple', {
      method: 'POST',
      body: { messageIds },
    });
  },
};

export default messageService;
