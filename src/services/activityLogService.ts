import logService from './api/logService';

export type ActivityAction = 'login' | 'logout';

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: ActivityAction;
  timestamp: string; // ISO
  deviceInfo?: string;
}

/**
 * Ce service servait initialement de stockage local.
 * Il est maintenant un "pont" vers logService (API Backend)
 * pour assurer la synchronisation entre tous les appareils.
 */
export const activityLogService = {
  // Récupérer tous les logs depuis l'API
  async getAll(): Promise<ActivityLog[]> {
    const logs = await logService.list();
    return logs.map(l => ({
      id: l.id || `log-${l.timestamp.getTime()}`,
      userId: l.userId,
      userName: l.userName,
      userRole: l.userRole,
      action: l.action as ActivityAction,
      timestamp: l.timestamp.toISOString(),
      deviceInfo: l.deviceInfo
    }));
  },

  // Loguer une action en DB
  async add(action: ActivityAction, user: { id: string; fullName?: string; email?: string; role: string }) {
    return logService.addAction(
      user.id,
      user.fullName || user.email || user.id,
      user.role,
      action
    );
  },

  async logLogin(user: { id: string; fullName?: string; email?: string; role: string }) {
    return this.add('login', user);
  },

  async logLogout(user: { id: string; fullName?: string; email?: string; role: string }) {
    return this.add('logout', user);
  },

  // Utilitaires de filtrage (pourront être optimisés côté serveur plus tard)
  async getByDate(date: Date): Promise<ActivityLog[]> {
    const all = await this.getAll();
    const day = date.toISOString().slice(0, 10);
    return all.filter((l) => l.timestamp.slice(0, 10) === day);
  },

  // Version synchrone pour l'UI (évite les crashs .filter sur Promise)
  getUsersFromLogsSync(allLogs: any[]): { id: string; name: string; role: string }[] {
    if (!Array.isArray(allLogs)) return [];
    const map = new Map<string, { id: string; name: string; role: string }>();
    for (const l of allLogs) {
      if (l && l.userId && !map.has(l.userId)) {
        map.set(l.userId, { id: l.userId, name: l.userName, role: l.userRole });
      }
    }
    return Array.from(map.values());
  },

  async getUsersFromLogs(): Promise<{ id: string; name: string; role: string }[]> {
    const all = await this.getAll();
    return this.getUsersFromLogsSync(all);
  },

  clear() {
    logService.clear();
  }
};

export default activityLogService;
