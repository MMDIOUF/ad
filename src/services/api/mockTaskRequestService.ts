// AUDIT: mockTaskRequestService délègue directement à apiClient avec mapRow() pour la normalisation
// snake_case ↔ camelCase. Pas de données hardcodées.
// Statut: OK — branché sur les vrais endpoints /task-requests/*.
import type { CreateTaskData, Task } from "./taskService";
import apiClient from "./config";

export type TaskRequestStatus = "pending" | "approved" | "rejected";

export interface TaskCreationRequest {
  id: string;
  title: string;
  description: string;
  priority: CreateTaskData["priority"];
  dueDate?: string;
  assignedTo?: string;
  requestedBy: string;
  requestedByName?: string;
  status: TaskRequestStatus;
  createdAt: string;
  updatedAt: string;
  decisionBy?: string;
  decisionNote?: string;
}

function mapRow(r: any): TaskCreationRequest {
  return {
    id: String(r.id),
    title: r.title ?? "",
    description: r.description ?? "",
    priority: (r.priority ?? "medium") as CreateTaskData["priority"],
    dueDate: r.due_date ?? r.dueDate ?? undefined,
    assignedTo: r.assigned_to ?? r.assignedTo ?? undefined,
    requestedBy: r.requested_by ?? r.requestedBy ?? "",
    requestedByName: r.requested_by_name ?? r.requestedByName ?? undefined,
    status: (r.status ?? "pending") as TaskRequestStatus,
    createdAt: r.created_at ?? r.createdAt ?? new Date().toISOString(),
    updatedAt: r.updated_at ?? r.updatedAt ?? new Date().toISOString(),
    decisionBy: r.decision_by ?? r.decisionBy ?? undefined,
    decisionNote: r.decision_note ?? r.decisionNote ?? undefined,
  };
}

export const mockTaskRequestService = {
  async getRequests(): Promise<TaskCreationRequest[]> {
    const rows = await apiClient<any[]>("/task-requests");
    return rows.map(mapRow);
  },
  async submitRequest(data: Omit<TaskCreationRequest, "id" | "status" | "createdAt" | "updatedAt">): Promise<TaskCreationRequest> {
    const row = await apiClient<any>("/task-requests", { method: "POST", body: data });
    return mapRow(row);
  },
  async modifyRequest(
    id: string,
    updates: Partial<Pick<TaskCreationRequest, "title" | "description" | "priority" | "dueDate" | "assignedTo">>
  ): Promise<TaskCreationRequest> {
    const row = await apiClient<any>(`/task-requests/${id}`, { method: "PATCH", body: updates });
    return mapRow(row);
  },
  async approveRequest(id: string, approverId: string): Promise<{ request: TaskCreationRequest; task: Task }> {
    const payload = await apiClient<any>(`/task-requests/${id}/approve`, { method: "PATCH", body: { approverId } });
    return { request: mapRow(payload.request), task: payload.task as Task };
  },
  async rejectRequest(id: string, approverId: string, note?: string): Promise<TaskCreationRequest> {
    const row = await apiClient<any>(`/task-requests/${id}/reject`, { method: "PATCH", body: { approverId, note } });
    return mapRow(row);
  },
};

export default mockTaskRequestService;
