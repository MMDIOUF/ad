// Service de gestion des assignations TA pour les superviseurs (persistance localStorage)
// Stockage: key 'supervisor_ta_map' => { [supervisorId: string]: string[] } (tableau d'IDs TA)

import mockUserService from '@/services/api/mockUserService';

const STORAGE_KEY = 'supervisor_ta_map';

type MapType = Record<string, string[]>;

function loadMap(): MapType {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveMap(map: MapType) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

export const mockSupervisorTAService = {
  async getAssignedTAIds(supervisorId: string): Promise<string[]> {
    const map = loadMap();
    return Array.isArray(map[supervisorId]) ? [...map[supervisorId]] : [];
  },

  async getAssignedTAs(supervisorId: string): Promise<any[]> {
    const ids = await this.getAssignedTAIds(supervisorId);
    const allTAs = await mockUserService.getUsersByRole('Téléopérateur');
    return allTAs.filter((u: any) => ids.includes(u.id));
  },

  async assignTA(supervisorId: string, taId: string): Promise<void> {
    if (!supervisorId || !taId) return;
    const map = loadMap();
    const list = Array.isArray(map[supervisorId]) ? map[supervisorId] : [];
    if (!list.includes(taId)) list.push(taId);
    map[supervisorId] = list;
    saveMap(map);
  },

  async unassignTA(supervisorId: string, taId: string): Promise<void> {
    if (!supervisorId || !taId) return;
    const map = loadMap();
    const list = Array.isArray(map[supervisorId]) ? map[supervisorId] : [];
    map[supervisorId] = list.filter((id) => id !== taId);
    saveMap(map);
  },

  async getAvailableTAs(supervisorId?: string): Promise<any[]> {
    // Retourne tous les TA existants (filtrage avancé non requis pour le moment)
    const allTAs = await mockUserService.getUsersByRole('Téléopérateur');
    if (!supervisorId) return allTAs;
    const assigned = new Set(await this.getAssignedTAIds(supervisorId));
    return allTAs.filter((u: any) => !assigned.has(u.id));
  },
};

export default mockSupervisorTAService;
