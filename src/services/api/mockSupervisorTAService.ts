// AUDIT: mockSupervisorTAService est un doublon exact de supervisorTaService.ts.
// Il délègue directement à apiClient. Pas de données hardcodées.
// Statut: OK — branché sur les vrais endpoints /supervisor-ta/*.
// NOTE: Préférer supervisorTaService directement dans les nouveaux composants pour éviter la duplication.
import apiClient from "./config";

export const mockSupervisorTAService = {
  getAssignedTAIds(supervisorId: string): Promise<string[]> {
    return apiClient<string[]>(`/supervisor-ta/${encodeURIComponent(supervisorId)}/assigned-ids`);
  },
  getAssignedTAs(supervisorId: string): Promise<any[]> {
    return apiClient<any[]>(`/supervisor-ta/${encodeURIComponent(supervisorId)}/assigned`);
  },
  assignTA(supervisorId: string, taId: string): Promise<void> {
    return apiClient<void>(`/supervisor-ta/${encodeURIComponent(supervisorId)}/assign`, {
      method: "POST",
      body: { taId },
    });
  },
  unassignTA(supervisorId: string, taId: string): Promise<void> {
    return apiClient<void>(`/supervisor-ta/${encodeURIComponent(supervisorId)}/unassign`, {
      method: "POST",
      body: { taId },
    });
  },
  getAvailableTAs(supervisorId?: string): Promise<any[]> {
    if (!supervisorId) return Promise.resolve([]);
    return apiClient<any[]>(`/supervisor-ta/${encodeURIComponent(supervisorId)}/available`);
  },
};

export default mockSupervisorTAService;
