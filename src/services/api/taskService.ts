import apiClient from './config';
import { mockTaskService } from './mockTaskService';

// Déterminer si nous sommes en environnement de développement
const IS_DEV = import.meta.env.DEV || window.location.hostname === 'localhost';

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
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockTaskService.getTasks(filters);
    }
    
    // Code pour l'environnement de production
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
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockTaskService.getTaskById(taskId);
    }
    return apiClient<Task>(`/tasks/${taskId}`);
  },

  // Créer une nouvelle tâche
  async createTask(taskData: CreateTaskData): Promise<Task> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockTaskService.createTask(taskData);
    }
    return apiClient<Task>('/tasks', {
      method: 'POST',
      body: taskData,
    });
  },

  // Mettre à jour une tâche
  async updateTask(taskId: string, taskData: UpdateTaskData): Promise<Task> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockTaskService.updateTask(taskId, taskData);
    }
    return apiClient<Task>(`/tasks/${taskId}`, {
      method: 'PUT',
      body: taskData,
    });
  },

  // Supprimer une tâche
  async deleteTask(taskId: string): Promise<void> {
    // Utiliser le service simulé en environnement de développement
    if (IS_DEV) {
      return mockTaskService.deleteTask(taskId);
    }
    return apiClient(`/tasks/${taskId}`, {
      method: 'DELETE',
    });
  },

  // Changer le statut d'une tâche
  async updateTaskStatus(taskId: string, status: string): Promise<Task> {
    // En développement, nous utiliserons la méthode updateTask du mock pour simplifier
    if (IS_DEV) {
      return mockTaskService.updateTask(taskId, { status } as UpdateTaskData);
    }
    return apiClient<Task>(`/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: { status },
    });
  },

  // Assigner une tâche à un utilisateur
  async assignTask(taskId: string, userId: string): Promise<Task> {
    // En développement, nous utiliserons la méthode updateTask du mock pour simplifier
    if (IS_DEV) {
      return mockTaskService.updateTask(taskId, { assignedTo: userId } as UpdateTaskData);
    }
    return apiClient<Task>(`/tasks/${taskId}/assign`, {
      method: 'PATCH',
      body: { assignedTo: userId },
    });
  },

  // Ajouter un commentaire à une tâche
  async addComment(taskId: string, content: string): Promise<Comment> {
    // En développement, nous utiliserons la méthode addComment du mock
    if (IS_DEV) {
      return mockTaskService.addComment(taskId, content);
    }
    return apiClient<Comment>(`/tasks/${taskId}/comments`, {
      method: 'POST',
      body: { content },
    });
  },

  // Supprimer un commentaire
  async deleteComment(taskId: string, commentId: string): Promise<void> {
    // Cette fonctionnalité n'est pas implémentée dans le mock, mais nous pouvons simuler une réponse vide
    if (IS_DEV) {
      return Promise.resolve();
    }
    return apiClient(`/tasks/${taskId}/comments/${commentId}`, {
      method: 'DELETE',
    });
  },

  // Télécharger un fichier joint
  async uploadAttachment(taskId: string, file: File): Promise<Attachment> {
    // Cette fonctionnalité n'est pas implémentée dans le mock, mais nous pouvons simuler une réponse
    if (IS_DEV) {
      return Promise.resolve({
        id: `attach-${Date.now()}`,
        name: file.name,
        url: `/uploads/${file.name}`,
        type: file.type.startsWith('image/') ? 'image' : 'document',
        size: file.size,
        uploadedBy: localStorage.getItem('currentUserId') || 'system',
        uploadedAt: new Date().toISOString()
      });
    }
    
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
    // Cette fonctionnalité n'est pas implémentée dans le mock, mais nous pouvons simuler une réponse vide
    if (IS_DEV) {
      return Promise.resolve();
    }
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
