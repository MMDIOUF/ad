import { 
  Task, 
  TaskPaginationResult, 
  TaskFilterOptions, 
  CreateTaskData, 
  UpdateTaskData, 
  Attachment 
} from './taskService';
import type { Comment } from './taskService';
import { createNotification } from '@/services/db/localDb';

// Clé de persistance locale
const TASKS_STORAGE_KEY = 'ipsos_tasks';

const loadTasks = (): Task[] => {
  try {
    const saved = localStorage.getItem(TASKS_STORAGE_KEY);
    return saved ? JSON.parse(saved) as Task[] : [];
  } catch {
    return [];
  }
};

const saveTasks = (tasks: Task[]) => {
  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // ignore
  }
};

const getCurrentUser = () => {
  try {
    const raw = localStorage.getItem('user') || sessionStorage.getItem('user');
    if (!raw) return { id: 'system', fullName: 'Système', role: '' };
    const u = JSON.parse(raw);
    return { id: u.id || 'system', fullName: u.fullName || 'Utilisateur', role: u.role || '' };
  } catch {
    return { id: 'system', fullName: 'Système', role: '' };
  }
};

// Service simulé pour la gestion des tâches
export const mockTaskService = {
  // Récupérer toutes les tâches avec pagination et filtres
  getTasks(filters: TaskFilterOptions = {}): Promise<TaskPaginationResult> {
    return new Promise((resolve) => {
      setTimeout(() => {
        let filteredTasks = [...loadTasks()];
        
        // Obtenir l'ID et le rôle de l'utilisateur connecté
        const userData = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || '{}');
        const currentUserId = userData.id || '';
        const currentUserRole = userData.role || '';
        
        // Par défaut, filtrer les tâches en fonction du rôle de l'utilisateur
        if (currentUserId) {
          if (["Super Admin", "Admin"].includes(currentUserRole)) {
            // Admins: pas de filtre supplémentaire (accès total)
          } else if (currentUserRole === 'Superviseur') {
            // Superviseur: tâches créées par lui, qui lui sont assignées, ou assignées à son équipe TA
            let teamIds: string[] = [];
            try {
              const raw = localStorage.getItem('supervisor_ta_map');
              const map = raw ? JSON.parse(raw) : {};
              const list = Array.isArray(map[currentUserId]) ? map[currentUserId] : [];
              teamIds = list;
            } catch {}
            const teamSet = new Set(teamIds);
            filteredTasks = filteredTasks.filter(task =>
              task.createdBy === currentUserId ||
              task.assignedTo === currentUserId ||
              (!!task.assignedTo && teamSet.has(task.assignedTo))
            );
          } else if (currentUserRole === 'Quality Control') {
            // QC: tâches créées par lui ou qui lui sont assignées
            filteredTasks = filteredTasks.filter(task =>
              task.createdBy === currentUserId ||
              task.assignedTo === currentUserId
            );
          } else {
            // Autres rôles (ex: Téléopérateur): uniquement les tâches qui leur sont assignées
            filteredTasks = filteredTasks.filter(task => task.assignedTo === currentUserId);
          }
        }
        
        // Appliquer les filtres explicites
        if (filters.status?.length) {
          filteredTasks = filteredTasks.filter(task => 
            filters.status?.includes(task.status)
          );
        }
        
        if (filters.priority?.length) {
          filteredTasks = filteredTasks.filter(task => 
            filters.priority?.includes(task.priority)
          );
        }
        
        if (filters.assignedTo?.length) {
          if (filters.assignedTo.includes('me')) {
            // Filtrer pour l'utilisateur courant (explicitement demandé)
            filteredTasks = filteredTasks.filter(task => 
              task.assignedTo === currentUserId
            );
          } else {
            filteredTasks = filteredTasks.filter(task => 
              task.assignedTo && filters.assignedTo?.includes(task.assignedTo)
            );
          }
        }
        
        if (filters.search) {
          const searchLower = filters.search.toLowerCase();
          filteredTasks = filteredTasks.filter(task => 
            task.title.toLowerCase().includes(searchLower) || 
            task.description.toLowerCase().includes(searchLower)
          );
        }
        
        // Pagination
        const page = filters.page || 1;
        const limit = filters.limit || 10;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedTasks = filteredTasks.slice(startIndex, endIndex);
        
        resolve({
          tasks: paginatedTasks,
          total: filteredTasks.length,
          page,
          limit,
          totalPages: Math.ceil(filteredTasks.length / limit)
        });
      }, 300);
    });
  },
  
  // Récupérer une tâche par son ID
  getTaskById(taskId: string): Promise<Task> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const task = loadTasks().find(t => t.id === taskId);
        if (task) {
          resolve({...task});
        } else {
          reject(new Error('Tâche non trouvée'));
        }
      }, 300);
    });
  },
  
  // Créer une nouvelle tâche
  createTask(taskData: CreateTaskData): Promise<Task> {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Créer une nouvelle tâche et la persister
        const now = new Date().toISOString();
        const current = loadTasks();
        const newTaskId = `task-${Date.now()}`;
        const { id: currentUserId, fullName: creatorName } = getCurrentUser();

        const newTask: Task = {
          id: newTaskId,
          ...taskData,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
          createdBy: currentUserId
        };

        const updated = [newTask, ...current];
        saveTasks(updated);
        // Notification pour l'utilisateur assigné (si précisé)
        if (newTask.assignedTo) {
          try {
            createNotification(newTask.assignedTo, 'Nouvelle tâche', `${creatorName} a créé la tâche \"${newTask.title}\" pour vous`);
          } catch {}
        }
        resolve({ ...newTask });
      }, 500);
    });
  },
  
  // Mettre à jour une tâche
  updateTask(taskId: string, taskData: UpdateTaskData): Promise<Task> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const all = loadTasks();
        const taskIndex = all.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
          const before = { ...all[taskIndex] };
          all[taskIndex] = {
            ...all[taskIndex],
            ...taskData,
            updatedAt: new Date().toISOString()
          };
          saveTasks(all);
          // Notification si réassignation
          if (taskData.assignedTo && taskData.assignedTo !== before.assignedTo) {
            try {
              const { fullName: actorName } = getCurrentUser();
              createNotification(taskData.assignedTo, 'Tâche assignée', `${actorName} vous a assigné la tâche \"${all[taskIndex].title}\"`);
            } catch {}
          }
          resolve({ ...all[taskIndex] });
        } else {
          reject(new Error('Tâche non trouvée'));
        }
      }, 300);
    });
  },
  
  // Supprimer une tâche
  deleteTask(taskId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const all = loadTasks();
        const taskIndex = all.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
          all.splice(taskIndex, 1);
          saveTasks(all);
          resolve();
        } else {
          reject(new Error('Tâche non trouvée'));
        }
      }, 300);
    });
  },
  
  // Assigner une tâche à un utilisateur
  assignTask(taskId: string, userId: string): Promise<Task> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const all = loadTasks();
        const taskIndex = all.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
          all[taskIndex].assignedTo = userId;
          all[taskIndex].updatedAt = new Date().toISOString();
          saveTasks(all);
          try {
            const { fullName: actorName } = getCurrentUser();
            createNotification(userId, 'Tâche assignée', `${actorName} vous a assigné la tâche \"${all[taskIndex].title}\"`);
          } catch {}
          resolve({ ...all[taskIndex] });
        } else {
          reject(new Error('Tâche non trouvée'));
        }
      }, 300);
    });
  },
  
  // Ajouter un commentaire à une tâche
  addComment(taskId: string, content: string): Promise<Comment> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const all = loadTasks();
        const taskIndex = all.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
          const { id: currentUserId, fullName: userName } = getCurrentUser();
          const now = new Date().toISOString();
          
          const newComment: Comment = {
            id: `comment-${Date.now()}`,
            content,
            userId: currentUserId,
            userName,
            createdAt: now,
            updatedAt: now
          };
          
          if (!all[taskIndex].comments) {
            all[taskIndex].comments = [];
          }
          
          all[taskIndex].comments?.push(newComment);
          all[taskIndex].updatedAt = now;
          saveTasks(all);
          resolve(newComment);
        } else {
          reject(new Error('Tâche non trouvée'));
        }
      }, 300);
    });
  }
};

// Exporter le service pour l'utiliser dans l'application
export default mockTaskService;
