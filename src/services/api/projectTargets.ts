import { projectService } from '@/services/api/projectService';
import mockUserService from '@/services/api/mockUserService';
import { createNotification } from '@/services/db/localDb';

export type DailyTarget = {
  id: string;
  projectId: string;
  date: string; // YYYY-MM-DD
  targetHours?: number;
  targetUnits?: number;
  targetTasks?: number;
  createdBy: string;
  createdAt: string;
};

export type DailyProgress = {
  id: string;
  projectId: string;
  date: string; // YYYY-MM-DD
  hours?: number;
  units?: number;
  tasks?: number;
  notes?: string;
  enteredBy: string;
  createdAt: string;
};

const TARGET_KEY = 'project_targets_v1';
const PROG_KEY = 'project_progress_v1';

function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
}
function save<T>(key: string, data: T) { try { localStorage.setItem(key, JSON.stringify(data)); } catch {} }
function genId(p: string) { return `${p}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`; }

export const projectTargets = {
  async upsertTarget(input: Omit<DailyTarget, 'id' | 'createdAt'> & { id?: string }): Promise<DailyTarget> {
    const list = load<DailyTarget[]>(TARGET_KEY, []);
    const now = new Date().toISOString();
    const idx = input.id ? list.findIndex(t => t.id === input.id) : list.findIndex(t => t.projectId === input.projectId && t.date === input.date);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...input, createdAt: list[idx].createdAt } as DailyTarget;
      save(TARGET_KEY, list); return list[idx];
    }
    const rec: DailyTarget = { id: genId('tgt'), createdAt: now, ...input } as DailyTarget;
    list.push(rec); save(TARGET_KEY, list); return rec;
  },
  async listTargets(filter: { projectId?: string; from?: string; to?: string } = {}): Promise<DailyTarget[]> {
    const list = load<DailyTarget[]>(TARGET_KEY, []);
    return list.filter(t => (
      (!filter.projectId || t.projectId === filter.projectId) &&
      (!filter.from || t.date >= filter.from) &&
      (!filter.to || t.date <= filter.to)
    ));
  },
  async addProgress(input: Omit<DailyProgress, 'id' | 'createdAt'>): Promise<DailyProgress> {
    const list = load<DailyProgress[]>(PROG_KEY, []);
    const rec: DailyProgress = { id: genId('prg'), createdAt: new Date().toISOString(), ...input };
    list.push(rec); save(PROG_KEY, list); return rec;
  },
  async listProgress(filter: { projectId?: string; from?: string; to?: string } = {}): Promise<DailyProgress[]> {
    const list = load<DailyProgress[]>(PROG_KEY, []);
    return list.filter(p => (
      (!filter.projectId || p.projectId === filter.projectId) &&
      (!filter.from || p.date >= filter.from) &&
      (!filter.to || p.date <= filter.to)
    ));
  },
  async computeDailyStatus(projectId: string, date: string) {
    const [targets, progress, projects] = await Promise.all([
      this.listTargets({ projectId, from: date, to: date }),
      this.listProgress({ projectId, from: date, to: date }),
      projectService.getProjects(),
    ]);
    const proj = projects.find(p => p.id === projectId);
    const t = targets.find(_ => true); // one per date
    const sum = progress.reduce((acc, p) => ({
      hours: acc.hours + (p.hours || 0),
      units: acc.units + (p.units || 0),
      tasks: acc.tasks + (p.tasks || 0),
    }), { hours: 0, units: 0, tasks: 0 });

    const rates = {
      hoursRate: t?.targetHours ? Math.round(Math.min(100, (sum.hours / t.targetHours) * 100)) : 0,
      unitsRate: t?.targetUnits ? Math.round(Math.min(100, (sum.units / t.targetUnits) * 100)) : 0,
      tasksRate: t?.targetTasks ? Math.round(Math.min(100, (sum.tasks / t.targetTasks) * 100)) : 0,
    };

    const anyTarget = (t?.targetHours || 0) + (t?.targetUnits || 0) + (t?.targetTasks || 0) > 0;
    const avg = (() => {
      const vals = [rates.hoursRate, rates.unitsRate, rates.tasksRate].filter(v => v > 0);
      return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
    })();

    let severity: 'none' | 'comfort' | 'warning' | 'critical' = 'none';
    if (anyTarget) {
      severity = avg >= 90 ? 'comfort' : avg >= 60 ? 'warning' : 'critical';
    }

    return {
      projectId,
      projectName: proj?.name || projectId,
      projectType: (proj as any)?.projectType,
      date,
      targets: t,
      actual: sum,
      rates,
      severity,
    };
  },
  async notifyIfNeeded(projectId: string, date: string) {
    const status = await this.computeDailyStatus(projectId, date);
    if (status.severity === 'none' || status.severity === 'comfort') return;
    // Notify Admins and Supervisors
    try {
      const users = await mockUserService.getUsers();
      const targets = users.filter(u => u.role === 'Admin' || u.role === 'Superviseur');
      const title = status.severity === 'critical' ? 'Alerte critique projet' : 'Alerte projet';
      const content = `${status.projectName} (${status.projectType || '—'}) — ${date}\nObjectifs non atteints (score ~ ${Math.max(status.rates.hoursRate, status.rates.unitsRate, status.rates.tasksRate)}%).`;
      targets.forEach(u => {
        try { createNotification(u.id, title, content); } catch {}
      });
    } catch {}
  }
};

export default projectTargets;
