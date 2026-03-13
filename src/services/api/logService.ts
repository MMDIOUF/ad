import { ConnectionLog, LogAction } from '@/types/logs';
import { API_URL } from '@/config/constants';

export const logService = {
  async list(): Promise<ConnectionLog[]> {
    try {
      const response = await fetch(`${API_URL}/journal`);
      if (!response.ok) throw new Error('Failed to fetch logs');
      const data = await response.json();
      return (data.journal || []).map((l: any) => ({
        ...l,
        timestamp: new Date(l.timestamp)
      }));
    } catch (error) {
      console.error('Error fetching logs:', error);
      return [];
    }
  },

  async addAction(userId: string, userName: string, userRole: string, action: LogAction, deviceInfo?: string, ipAddress?: string) {
    try {
      await fetch(`${API_URL}/journal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          userName,
          userRole,
          action,
          device: deviceInfo || navigator.userAgent,
          ipAddress
        })
      });
    } catch (error) {
      console.error('Error adding log action:', error);
    }
  },

  async addLogin(userId: string, userName: string, userRole: string) {
    return this.addAction(userId, userName, userRole, 'login');
  },

  async addLogout(userId: string, userName: string, userRole: string) {
    return this.addAction(userId, userName, userRole, 'logout');
  },

  clear() {
    // No-op for DB-backed logs or implement if needed
    console.warn('Clear journal not implemented for DB version');
  }
};

export default logService;
