// AUDIT: mockTaskService délègue 100% à taskService (le vrai service).
// C'est un proxy transparent sans données hardcodées.
// Statut: OK — branché sur le vrai service taskService.
import type {
  Task,
  TaskPaginationResult,
  TaskFilterOptions,
  CreateTaskData,
  UpdateTaskData,
  Comment,
} from "./taskService";
import { taskService } from "./taskService";

export const mockTaskService = {
  getTasks(filters: TaskFilterOptions = {}): Promise<TaskPaginationResult> {
    return taskService.getTasks(filters);
  },
  getTaskById(taskId: string): Promise<Task> {
    return taskService.getTaskById(taskId);
  },
  createTask(taskData: CreateTaskData): Promise<Task> {
    return taskService.createTask(taskData);
  },
  updateTask(taskId: string, taskData: UpdateTaskData): Promise<Task> {
    return taskService.updateTask(taskId, taskData);
  },
  deleteTask(taskId: string): Promise<void> {
    return taskService.deleteTask(taskId);
  },
  assignTask(taskId: string, userId: string): Promise<Task> {
    return taskService.assignTask(taskId, userId);
  },
  addComment(taskId: string, content: string): Promise<Comment> {
    return taskService.addComment(taskId, content);
  },
};

export default mockTaskService;
