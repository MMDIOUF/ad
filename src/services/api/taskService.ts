import apiClient from './config';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string; // User ID
  assignedTo?: string; // User ID
  category?: string;
  tags?: string[];
  comments?: Comment[];
  attachments?: Attachment[];
  estimatedHours?: number;
  actualHours?: number;
  projectId?: string;
  parentTaskId?: string;
  subTasks?: Task[];
}

export interface Comment {
  id: string;
  content: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: string; // 'image', 'document', 'other'
  size: number;
  uploadedBy: string;
  uploadedAt: string;
}

export interface CreateTaskData {
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate?: string;
  assignedTo?: string;
  category?: string;
  tags?: string[];
  estimatedHours?: number;
  projectId?: string;
  parentTaskId?: string;
}

export interface UpdateTaskData {
  title?: string;
  description?: string;
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  dueDate?: string | null;
  assignedTo?: string | null;
  category?: string;
  tags?: string[];
  estimatedHours?: number;
  actualHours?: number;
}

export interface TaskFilterOptions {
  status?: string[];
  priority?: string[];
  assignedTo?: string[];
  createdBy?: string[];
  category?: string[];
  tags?: string[];
  dueDateFrom?: string;
  dueDateTo?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface TaskPaginationResult {
  tasks: Task[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const taskService = {
  // Récupérer toutes les tâches avec pagination et filtres
  async getTasks(filters: TaskFilterOptions = {}): Promise<TaskPaginationResult> {
    const queryParams = new URLSearchParams();
    
    // Ajouter les filtres aux paramètres de requête
    Object.entries(filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach(v => queryParams.append(key, v));
      } else if (value !== undefined && value !== '') {
        queryParams.append(key, String(value));
      }
    });

    return apiClient<TaskPaginationResult>(`/tasks?${queryParams.toString()}`);
  },

  // Récupérer une tâche par son ID
  async getTaskById(taskId: string): Promise<Task> {
    return apiClient<Task>(`/tasks/${taskId}`);
  },

  // Créer une nouvelle tâche
  async createTask(taskData: CreateTaskData): Promise<Task> {
    return apiClient<Task>('/tasks', {
      method: 'POST',
      body: taskData,
    });
  },

  // Mettre à jour une tâche
  async updateTask(taskId: string, taskData: UpdateTaskData): Promise<Task> {
    return apiClient<Task>(`/tasks/${taskId}`, {
      method: 'PUT',
      body: taskData,
    });
  },

  // Supprimer une tâche
  async deleteTask(taskId: string): Promise<void> {
    return apiClient(`/tasks/${taskId}`, {
      method: 'DELETE',
    });
  },

  // Changer le statut d'une tâche
  async updateTaskStatus(taskId: string, status: string): Promise<Task> {
    return apiClient<Task>(`/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: { status },
    });
  },

  // Assigner une tâche à un utilisateur
  async assignTask(taskId: string, userId: string): Promise<Task> {
    return apiClient<Task>(`/tasks/${taskId}/assign`, {
      method: 'PATCH',
      body: { assignedTo: userId },
    });
  },

  // Ajouter un commentaire à une tâche
  async addComment(taskId: string, content: string): Promise<Comment> {
    return apiClient<Comment>(`/tasks/${taskId}/comments`, {
      method: 'POST',
      body: { content },
    });
  },

  // Supprimer un commentaire
  async deleteComment(taskId: string, commentId: string): Promise<void> {
    return apiClient(`/tasks/${taskId}/comments/${commentId}`, {
      method: 'DELETE',
    });
  },

  // Télécharger un fichier joint
  async uploadAttachment(taskId: string, file: File): Promise<Attachment> {
    const formData = new FormData();
    formData.append('file', file);

    return apiClient<Attachment>(`/tasks/${taskId}/attachments`, {
      method: 'POST',
      body: formData,
      headers: {
        // Ne pas définir Content-Type pour FormData, le navigateur le fera automatiquement
      },
    });
  },

  // Supprimer un fichier joint
  async deleteAttachment(taskId: string, attachmentId: string): Promise<void> {
    return apiClient(`/tasks/${taskId}/attachments/${attachmentId}`, {
      method: 'DELETE',
    });
  },

  // Récupérer les tâches assignées à l'utilisateur connecté
  async getMyTasks(filters: Omit<TaskFilterOptions, 'assignedTo'> = {}): Promise<TaskPaginationResult> {
    return this.getTasks({
      ...filters,
      assignedTo: ['me'], // Filtre spécial pour les tâches de l'utilisateur connecté
    });
  },

  // Récupérer les tâches créées par l'utilisateur connecté
  async getTasksCreatedByMe(filters: Omit<TaskFilterOptions, 'createdBy'> = {}): Promise<TaskPaginationResult> {
    return this.getTasks({
      ...filters,
      createdBy: ['me'], // Filtre spécial pour les tâches créées par l'utilisateur connecté
    });
  },
};

export default taskService;
