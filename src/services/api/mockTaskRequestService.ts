import { CreateTaskData, Task, UpdateTaskData } from './taskService';
import mockTaskService from './mockTaskService';

export type TaskRequestStatus = 'pending' | 'approved' | 'rejected';

export interface TaskCreationRequest {
  id: string;
  title: string;
  description: string;
  priority: CreateTaskData['priority'];
  dueDate?: string;
  assignedTo?: string; // optional: TA id
  requestedBy: string; // supervisor or other user id
  requestedByName?: string;
  status: TaskRequestStatus;
  createdAt: string;
  updatedAt: string;
  decisionBy?: string;
  decisionNote?: string;
}

const STORAGE_KEY = 'task_creation_requests';

function load(): TaskCreationRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TaskCreationRequest[]) : [];
  } catch {
    return [];
  }
}

function save(list: TaskCreationRequest[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

export const mockTaskRequestService = {
  async getRequests(): Promise<TaskCreationRequest[]> {
    return new Promise((resolve) => setTimeout(() => resolve(load()), 200));
  },

  async submitRequest(data: Omit<TaskCreationRequest, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<TaskCreationRequest> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const list = load();
        const now = new Date().toISOString();
        const req: TaskCreationRequest = {
          id: `treq-${Date.now()}`,
          title: data.title,
          description: data.description,
          priority: data.priority,
          dueDate: data.dueDate,
          assignedTo: data.assignedTo,
          requestedBy: data.requestedBy,
          requestedByName: data.requestedByName,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
        };
        const next = [req, ...list];
        save(next);
        resolve(req);
      }, 300);
    });
  },

  async modifyRequest(id: string, updates: Partial<Pick<TaskCreationRequest, 'title' | 'description' | 'priority' | 'dueDate' | 'assignedTo'>>): Promise<TaskCreationRequest> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const list = load();
        const idx = list.findIndex(r => r.id === id);
        if (idx === -1) return reject(new Error('Demande introuvable'));
        list[idx] = { ...list[idx], ...updates, updatedAt: new Date().toISOString() };
        save(list);
        resolve(list[idx]);
      }, 300);
    });
  },

  async approveRequest(id: string, approverId: string): Promise<{ request: TaskCreationRequest; task: Task }>{
    return new Promise((resolve, reject) => {
      setTimeout(async () => {
        const list = load();
        const idx = list.findIndex(r => r.id === id);
        if (idx === -1) return reject(new Error('Demande introuvable'));
        const req = list[idx];
        // Create the real task
        const task = await mockTaskService.createTask({
          title: req.title,
          description: req.description,
          priority: req.priority,
          dueDate: req.dueDate || '',
          assignedTo: req.assignedTo || '',
        } as CreateTaskData);
        // Update request
        list[idx] = { ...req, status: 'approved', decisionBy: approverId, updatedAt: new Date().toISOString() };
        save(list);
        resolve({ request: list[idx], task });
      }, 400);
    });
  },

  async rejectRequest(id: string, approverId: string, note?: string): Promise<TaskCreationRequest> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const list = load();
        const idx = list.findIndex(r => r.id === id);
        if (idx === -1) return reject(new Error('Demande introuvable'));
        list[idx] = { ...list[idx], status: 'rejected', decisionBy: approverId, decisionNote: note, updatedAt: new Date().toISOString() };
        save(list);
        resolve(list[idx]);
      }, 300);
    });
  },
};

export default mockTaskRequestService;
