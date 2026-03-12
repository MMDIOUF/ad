export type ActivityAction = 'login' | 'logout';

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: ActivityAction;
  timestamp: string; // ISO
}

const KEY = 'activity_logs';

function load(): ActivityLog[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr;
  } catch {
    return [];
  }
}

function save(list: ActivityLog[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}

export const activityLogService = {
  getAll(): ActivityLog[] {
    return load();
  },
  clear() {
    save([]);
  },
  add(action: ActivityAction, user: { id: string; fullName?: string; email?: string; role: string }) {
    const log: ActivityLog = {
      id: `${action}-${user.id}-${Date.now()}`,
      userId: user.id,
      userName: user.fullName || user.email || user.id,
      userRole: user.role,
      action,
      timestamp: new Date().toISOString(),
    };
    const list = load();
    list.unshift(log);
    save(list);
    return log;
  },
  logLogin(user: { id: string; fullName?: string; email?: string; role: string }) {
    return this.add('login', user);
  },
  logLogout(user: { id: string; fullName?: string; email?: string; role: string }) {
    return this.add('logout', user);
  },
  getByDate(date: Date) {
    const day = date.toISOString().slice(0, 10);
    return load().filter((l) => l.timestamp.slice(0, 10) === day);
  },
  getUsersFromLogs(): { id: string; name: string; role: string }[] {
    const map = new Map<string, { id: string; name: string; role: string }>();
    for (const l of load()) {
      if (!map.has(l.userId)) {
        map.set(l.userId, { id: l.userId, name: l.userName, role: l.userRole });
      }
    }
    return Array.from(map.values());
  },
};

export default activityLogService;
