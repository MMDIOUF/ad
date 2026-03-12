import { ConnectionLog, createConnectionLog, LogAction } from '@/types/logs';

const STORAGE_KEY = 'ipsos_connection_logs';

function read(): ConnectionLog[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    // revive Date
    return (parsed as any[]).map((l) => ({ ...l, timestamp: new Date(l.timestamp) }));
  } catch {
    return [];
  }
}

function write(logs: ConnectionLog[]) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(
      logs.map((l) => ({ ...l, timestamp: l.timestamp instanceof Date ? l.timestamp.toISOString() : l.timestamp }))
    )
  );
}

export const logService = {
  list(): ConnectionLog[] {
    return read().sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  },
  add(log: ConnectionLog) {
    const logs = read();
    logs.push(log);
    write(logs);
  },
  addAction(userId: string, userName: string, userRole: string, action: LogAction, deviceInfo?: string, ipAddress?: string) {
    const log = createConnectionLog(userId, userName, userRole, action, deviceInfo, ipAddress);
    this.add(log);
  },
  addLogin(userId: string, userName: string, userRole: string) {
    this.addAction(userId, userName, userRole, 'login', navigator.userAgent);
  },
  addLogout(userId: string, userName: string, userRole: string) {
    this.addAction(userId, userName, userRole, 'logout', navigator.userAgent);
  },
  clear() {
    write([]);
  }
};

export default logService;
