// Types pour les journaux de connexion
export type LogAction = 'login' | 'logout';

export interface ConnectionLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: LogAction;
  timestamp: Date;
  deviceInfo?: string;
  ipAddress?: string;
}

// Fonction utilitaire pour créer un log
export const createConnectionLog = (
  userId: string,
  userName: string,
  userRole: string,
  action: LogAction,
  deviceInfo?: string,
  ipAddress?: string
): ConnectionLog => ({
  id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
  userId,
  userName,
  userRole,
  action,
  timestamp: new Date(),
  deviceInfo,
  ipAddress
});
