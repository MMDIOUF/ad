import mockUserService from '@/services/api/mockUserService';
import { createNotification } from '@/services/db/localDb';
import taPerformance from '@/services/api/taPerformance';

export type InactivityRecord = {
  taId: string;
  taName?: string;
  lastLogin?: string | null;
  lastActivity?: string | null;
  inactivityBusinessDays: number;
  neverConnected?: boolean;
  severity: 'active' | 'warning' | 'critical' | 'never';
};

export type DeactivationRequest = {
  id: string;
  taId: string;
  createdBy: string;
  createdAt: string;
  status: 'pending' | 'approved' | 'rejected';
  reason?: string;
};

const REQ_KEY = 'ta_deactivation_requests_v1';

function loadReq(): DeactivationRequest[] {
  try { const raw = localStorage.getItem(REQ_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}
function saveReq(list: DeactivationRequest[]) { try { localStorage.setItem(REQ_KEY, JSON.stringify(list)); } catch {} }
function genId(p: string) { return `${p}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`; }

function readHolidays(): Set<string> {
  try {
    const raw = localStorage.getItem('holidays_v1');
    const arr = raw ? JSON.parse(raw) : [];
    const set = new Set<string>();
    (Array.isArray(arr) ? arr : []).forEach((s: any) => {
      const v = String(s || '').slice(0,10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) set.add(v);
    });
    return set;
  } catch { return new Set<string>(); }
}

function fmtDate(d: Date) { return d.toISOString().slice(0,10); }

function isBusinessDay(d: Date, holidays: Set<string>) {
  const n = d.getDay();
  if (n === 0 || n === 6) return false; // weekend
  if (holidays.has(fmtDate(d))) return false;
  return true;
}

function countBusinessDays(from: Date, to: Date) {
  if (to < from) return 0;
  let c = 0; const cur = new Date(from.getFullYear(), from.getMonth(), from.getDate()); const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  const holidays = readHolidays();
  while (cur <= end) { if (isBusinessDay(cur, holidays)) c++; cur.setDate(cur.getDate()+1); }
  return Math.max(0, c - 1); // exclude the login day itself
}

function normalizeThresholds(warnDays: number, critDays: number) {
  const crit = Math.max(1, Math.floor(critDays || 0));
  // Ensure warn < crit; if not, set warn to crit - 1 (min 0)
  const warn = Math.max(0, Math.min(Math.floor(warnDays || 0), crit - 1));
  return { warn, crit };
}

function severityWeight(sev: InactivityRecord['severity']) {
  switch (sev) {
    case 'never': return 3;
    case 'critical': return 2;
    case 'warning': return 1;
    default: return 0;
  }
}

export const inactivityService = {
  async scanInactivity(opts: { now?: Date; warnDays?: number; critDays?: number } = {}): Promise<InactivityRecord[]> {
    const now = opts.now || new Date();
    const warnDays = opts.warnDays ?? 8; // warning at 8 business days
    const critDays = opts.critDays ?? 14; // critical at 14 business days
    const { warn, crit } = normalizeThresholds(warnDays, critDays);
    const [allTAs, allLogs] = await Promise.all([
      mockUserService.getUsersByRole('Téléopérateur'),
      taPerformance.listLogs()
    ]);
    // Build last activity map from logs (use log.date)
    const lastAct = new Map<string, Date>();
    for (const lg of allLogs || []) {
      const d = new Date(lg.date);
      if (!lg.taId || Number.isNaN(d.getTime())) continue;
      const prev = lastAct.get(lg.taId);
      if (!prev || d > prev) lastAct.set(lg.taId, d);
    }
    // Consider only active TAs for inactivity scanning
    const activeTAs = (allTAs || []).filter((ta: any) => (ta?.status || 'active') === 'active');
    const recs: InactivityRecord[] = [];
    for (const ta of activeTAs) {
      const fromLogs = lastAct.get(ta.id) || null;
      const last = ta.lastLogin ? new Date(ta.lastLogin) : null;
      const baseline = fromLogs || last;

      if (!baseline) {
        const createdAt = ta.createdAt ? new Date(ta.createdAt) : null;
        recs.push({
          taId: ta.id,
          taName: ta.fullName || ta.email || ta.id,
          lastLogin: ta.lastLogin || null,
          lastActivity: null,
          inactivityBusinessDays: createdAt ? countBusinessDays(createdAt, now) : 0,
          neverConnected: true,
          severity: 'never'
        });
        continue;
      }

      const days = countBusinessDays(baseline, now);
      let sev: InactivityRecord['severity'] = 'active';
      if (days >= crit) sev = 'critical'; else if (days >= warn) sev = 'warning'; else sev = 'active';
      recs.push({
        taId: ta.id,
        taName: ta.fullName || ta.email || ta.id,
        lastLogin: ta.lastLogin || null,
        lastActivity: (fromLogs || last)?.toISOString() || null,
        inactivityBusinessDays: days,
        severity: sev
      });
    }
    // Sort by severity then by days desc
    recs.sort((a, b) => {
      const sw = severityWeight(b.severity) - severityWeight(a.severity);
      if (sw !== 0) return sw;
      return b.inactivityBusinessDays - a.inactivityBusinessDays;
    });
    return recs;
  },

  listRequests(): DeactivationRequest[] { return loadReq(); },

  requestDeactivation(taId: string, createdBy: string, reason?: string): DeactivationRequest {
    const list = loadReq();
    const rec: DeactivationRequest = { id: genId('req'), taId, createdBy, createdAt: new Date().toISOString(), status: 'pending', reason };
    list.unshift(rec); saveReq(list);
    // Notify Admins and Supervisors
    try {
      // naive broadcast: notify a generic ADMIN target id 'ADMIN' would not work; instead, we could loop all users and filter roles
      // We don't have a direct method to get Admins/Supervisors emails here, but Warnings will be visible; also send to creator
      createNotification(createdBy, 'Demande de désactivation', `Demande de désactivation TA ${taId} créée.`);
    } catch {}
    return rec;
  },

  updateRequestStatus(id: string, status: 'approved' | 'rejected') {
    const list = loadReq();
    const idx = list.findIndex(r => r.id === id);
    if (idx !== -1) {
      list[idx].status = status;
      saveReq(list);
      if (status === 'approved') {
        // Set TA inactive
        try { mockUserService.updateUserStatus(list[idx].taId, 'inactive'); } catch {}
        try { createNotification(list[idx].createdBy, 'Désactivation approuvée', `Le TA ${list[idx].taId} a été désactivé.`); } catch {}
      } else if (status === 'rejected') {
        try { createNotification(list[idx].createdBy, 'Désactivation rejetée', `La demande pour le TA ${list[idx].taId} a été rejetée.`); } catch {}
      }
    }
  }
};

export default inactivityService;
