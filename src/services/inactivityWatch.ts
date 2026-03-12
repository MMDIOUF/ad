import inactivityService from '@/services/api/inactivityService';
import projectService from '@/services/api/projectService';
import mockSupervisorTAService from '@/services/api/mockSupervisorTAService';
import mockUserService from '@/services/api/mockUserService';
import { createNotificationOnce } from '@/services/db/localDb';

// Daily automated scan of TA inactivity and per-user views/notifications
// Privacy: we only store per-user minimal rows { taId, taName, inactivityBusinessDays }
// No timestamps are exposed to viewers.

const LAST_SCAN_KEY = 'ta_inactivity_last_scan_v1';
const VIEW_KEY_PREFIX = 'ta_inactivity_view_'; // + <userId>
const NOTIFIED_WARN8_PREFIX = 'ta_inactivity_notified_warn8_'; // per-user map { [taId]: 'YYYY-MM-DD' }
const NOTIFIED_CRIT14_PREFIX = 'ta_inactivity_notified_crit14_'; // per-user map { [taId]: 'YYYY-MM-DD' }

function todayStr() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function readJson<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
}
function writeJson<T>(key: string, value: T) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

async function buildResponsibilityMaps() {
  // Build TA -> Set<userId> mapping for Supervisors, RPs, QCs
  const [users, projects] = await Promise.all([
    mockUserService.getUsers(),
    projectService.getProjects(),
  ]);
  const roleById = new Map<string, string>();
  (users || []).forEach((u: any) => roleById.set(u.id, u.role));

  // Supervisors: explicit mapping
  const supervisors = (users || []).filter((u: any) => u.role === 'Superviseur');
  const taToSupervisors = new Map<string, Set<string>>();
  for (const sup of supervisors) {
    try {
      const ids = await mockSupervisorTAService.getAssignedTAIds(sup.id);
      for (const taId of ids) {
        if (!taToSupervisors.has(taId)) taToSupervisors.set(taId, new Set());
        taToSupervisors.get(taId)!.add(sup.id);
      }
    } catch {}
  }

  // Projects: map TA -> RPs (managerId) and QC/Superviseur in members
  const taToRPs = new Map<string, Set<string>>();
  const taToQCs = new Map<string, Set<string>>();
  const taToMembersSup = new Map<string, Set<string>>();
  for (const p of (projects || [])) {
    const assigned: string[] = Array.isArray(p.assignedTAs) ? p.assignedTAs : [];
    if (!assigned.length) continue;
    for (const taId of assigned) {
      if (p.managerId) {
        if (!taToRPs.has(taId)) taToRPs.set(taId, new Set());
        taToRPs.get(taId)!.add(p.managerId);
      }
      const members: string[] = Array.isArray(p.members) ? p.members : [];
      for (const mid of members) {
        const role = roleById.get(mid) || '';
        if (role === 'Quality Control') {
          if (!taToQCs.has(taId)) taToQCs.set(taId, new Set());
          taToQCs.get(taId)!.add(mid);
        }
        if (role === 'Superviseur') {
          if (!taToMembersSup.has(taId)) taToMembersSup.set(taId, new Set());
          taToMembersSup.get(taId)!.add(mid);
        }
      }
    }
  }

  return { roleById, taToSupervisors, taToRPs, taToQCs, taToMembersSup };
}

export async function runDailyInactivityScan() {
  const runDate = todayStr();
  const last = localStorage.getItem(LAST_SCAN_KEY);
  if (last === runDate) return; // already done today

  // Try to sync holidays if a local file exists (optional, non-blocking)
  try {
    const res = await fetch('/holidays-sn.json');
    if (res.ok) {
      const arr = await res.json();
      localStorage.setItem('holidays_v1', JSON.stringify(arr));
    }
  } catch {}

  // 1) Scan inactivity (business days)
  const recs = await inactivityService.scanInactivity({ warnDays: 8, critDays: 14 });
  const inactive = (recs || []).filter(r => (r.severity === 'warning' || r.severity === 'critical' || r.severity === 'never'));
  if (inactive.length === 0) {
    localStorage.setItem(LAST_SCAN_KEY, runDate);
    return;
  }

  // 2) Build responsibility mappings
  const { roleById, taToSupervisors, taToRPs, taToQCs, taToMembersSup } = await buildResponsibilityMaps();

  // 3) For each responsible (QC, RP, Sup), build view and notify on first threshold hit
  const viewByUser = new Map<string, Array<{ taId: string; taName: string; inactivityBusinessDays: number; neverConnected?: boolean; severity?: string }>>();

  function addRow(uid: string, row: { taId: string; taName: string; inactivityBusinessDays: number }) {
    if (!viewByUser.has(uid)) viewByUser.set(uid, []);
    viewByUser.get(uid)!.push(row);
  }

  for (const r of inactive) {
    const taId = r.taId;
    const row = { taId, taName: r.taName || taId, inactivityBusinessDays: r.inactivityBusinessDays, neverConnected: r.neverConnected, severity: r.severity };
    const resp = new Set<string>();
    (taToSupervisors.get(taId) || new Set()).forEach(uid => resp.add(uid));
    (taToRPs.get(taId) || new Set()).forEach(uid => resp.add(uid));
    (taToQCs.get(taId) || new Set()).forEach(uid => resp.add(uid));
    (taToMembersSup.get(taId) || new Set()).forEach(uid => resp.add(uid));

    resp.forEach(uid => addRow(uid, row));
  }

  // 4) Persist per-user view, send notifications if threshold crossed first time
  const notifWarnTitle = 'TA inactif (8+ jours ouvrés)';
  const notifCritTitle = 'TA inactif critique (14+ jours ouvrés)';
  viewByUser.forEach((rows, uid) => {
    // Sort desc by inactivity days
    rows.sort((a, b) => b.inactivityBusinessDays - a.inactivityBusinessDays);
    writeJson(VIEW_KEY_PREFIX + uid, rows);

    const notifiedWarn = readJson<Record<string, string>>(NOTIFIED_WARN8_PREFIX + uid, {});
    const notifiedCrit = readJson<Record<string, string>>(NOTIFIED_CRIT14_PREFIX + uid, {});
    const today = runDate;
    for (const row of rows) {
      // Warning notifications (8+)
      if ((row.inactivityBusinessDays || 0) >= 8 && !notifiedWarn[row.taId]) {
        try {
          createNotificationOnce(uid, `inact-warn8-${row.taId}`, notifWarnTitle, `Le TA ${row.taName} est inactif depuis ${row.inactivityBusinessDays} jours ouvrés.`);
        } catch {}
        notifiedWarn[row.taId] = today;
      }
      // Critical notifications (14+) for responsible users as well
      if ((row.inactivityBusinessDays || 0) >= 14 && !notifiedCrit[row.taId]) {
        try {
          createNotificationOnce(uid, `inact-crit14-${row.taId}`, notifCritTitle, `Le TA ${row.taName} est inactif depuis ${row.inactivityBusinessDays} jours ouvrés.`);
        } catch {}
        notifiedCrit[row.taId] = today;
      }
    }
    writeJson(NOTIFIED_WARN8_PREFIX + uid, notifiedWarn);
    writeJson(NOTIFIED_CRIT14_PREFIX + uid, notifiedCrit);
  });

  // 4b) Notify Admin and Super Admin for critical TAs (14+)
  try {
    const users = await mockUserService.getUsers();
    const adminIds = (users || []).filter((u: any) => u.role === 'Admin' || u.role === 'Super Admin').map((u: any) => u.id);
    const crit = inactive.filter(r => (r.inactivityBusinessDays || 0) >= 14);
    const today = runDate;
    for (const adminId of adminIds) {
      const notifiedCrit = readJson<Record<string, string>>(NOTIFIED_CRIT14_PREFIX + adminId, {});
      for (const r of crit) {
        if (!notifiedCrit[r.taId]) {
          try {
            createNotificationOnce(adminId, `inact-crit14-${r.taId}`, 'Alerte critique TA', `Le TA ${r.taName} est inactif depuis ${r.inactivityBusinessDays} jours ouvrés.`);
          } catch {}
          notifiedCrit[r.taId] = today;
        }
      }
      writeJson(NOTIFIED_CRIT14_PREFIX + adminId, notifiedCrit);
    }
  } catch {}

  // 5) Mark last run date
  localStorage.setItem(LAST_SCAN_KEY, runDate);
}

let started = false;
export function initInactivityWatch() {
  if (started) return; started = true;
  // Run immediately on init (defer a bit to allow app state to settle)
  setTimeout(() => { runDailyInactivityScan().catch(() => {}); }, 1200);
  // Then check every 6 hours if a new day started
  setInterval(() => { runDailyInactivityScan().catch(() => {}); }, 6 * 60 * 60 * 1000);
}
