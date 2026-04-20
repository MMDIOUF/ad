// AUDIT: mockUserRequestService délègue directement à apiClient avec mapRow() pour la normalisation
// des noms de colonnes snake_case ↔ camelCase. Pas de données hardcodées.
// Statut: OK — branché sur les vrais endpoints /user-requests/*.
import apiClient from "./config";

export interface UserCreationRequest {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  department?: string;
  position?: string;
  requestedBy: string;
  requestedAt: string;
  status: "pending" | "approved" | "rejected";
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  temporaryPassword?: string;
}

function mapRow(r: any): UserCreationRequest {
  return {
    id: String(r.id),
    firstName: r.first_name ?? r.firstName ?? "",
    lastName: r.last_name ?? r.lastName ?? "",
    email: r.email ?? "",
    role: r.role ?? "",
    department: r.department ?? undefined,
    position: r.position ?? undefined,
    requestedBy: r.requested_by ?? r.requestedBy ?? "",
    requestedAt: r.requested_at ?? r.requestedAt ?? new Date().toISOString(),
    status: r.status ?? "pending",
    approvedBy: r.approved_by ?? r.approvedBy ?? undefined,
    approvedAt: r.approved_at ?? r.approvedAt ?? undefined,
    rejectedBy: r.rejected_by ?? r.rejectedBy ?? undefined,
    rejectedAt: r.rejected_at ?? r.rejectedAt ?? undefined,
    rejectionReason: r.rejection_reason ?? r.rejectionReason ?? undefined,
    temporaryPassword: r.temporary_password ?? r.temporaryPassword ?? undefined,
  };
}

export const mockUserRequestService = {
  async getRequests(): Promise<UserCreationRequest[]> {
    const rows = await apiClient<any[]>("/user-requests");
    return rows.map(mapRow);
  },
  async getPendingRequests(): Promise<UserCreationRequest[]> {
    const rows = await apiClient<any[]>("/user-requests/pending");
    return rows.map(mapRow);
  },
  async getRequestsBySupervisor(supervisorId: string): Promise<UserCreationRequest[]> {
    const rows = await apiClient<any[]>(`/user-requests/supervisor/${encodeURIComponent(supervisorId)}`);
    return rows.map(mapRow);
  },
  async createRequest(requestData: Omit<UserCreationRequest, "id" | "status" | "requestedAt">): Promise<UserCreationRequest> {
    const row = await apiClient<any>("/user-requests", {
      method: "POST",
      body: requestData,
    });
    return mapRow(row);
  },
  async approveRequest(requestId: string, adminId: string): Promise<UserCreationRequest> {
    const row = await apiClient<any>(`/user-requests/${requestId}/approve`, {
      method: "PATCH",
      body: { adminId },
    });
    return mapRow(row);
  },
  async rejectRequest(requestId: string, adminId: string, rejectionReason: string): Promise<UserCreationRequest> {
    const row = await apiClient<any>(`/user-requests/${requestId}/reject`, {
      method: "PATCH",
      body: { adminId, rejectionReason },
    });
    return mapRow(row);
  },
};

export default mockUserRequestService;
