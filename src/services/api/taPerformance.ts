import { taskService, Task } from '@/services/api/taskService';
import { projectService } from '@/services/api/projectService';

export type TimeLog = {
  id: string;
  taId: string;
  projectId: string;
  taskId?: string;
  date: string; // ISO date
  hours?: number; // time spent
  units?: number; // e.g. interviews/calls
  notes?: string;
  createdAt: string;
};

export type TAObjective = {
  id: string;
  taId: string;
  projectId: string;
  periodStart: string; // ISO date
  periodEnd: string;   // ISO date
  targetHours?: number;
  targetUnits?: number;
  targetTasks?: number;
  createdAt: string;
  updatedAt: string;
};

const LOGS_KEY = 'ta_logs_v1';
const OBJ_KEY = 'ta_objectives_v1';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save<T>(key: string, data: T) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
}

function genId(p: string) { return `${p}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`; }

export const taPerformance = {
  // Logs
  async addLog(log: Omit<TimeLog, 'id' | 'createdAt'>): Promise<TimeLog> {
    const list = load<TimeLog[]>(LOGS_KEY, []);
    const rec: TimeLog = { id: genId('log'), createdAt: new Date().toISOString(), ...log };
    list.push(rec); save(LOGS_KEY, list);
    return rec;
  },
  async listLogs(filter: { taId?: string; projectId?: string; from?: string; to?: string } = {}): Promise<TimeLog[]> {
    const list = load<TimeLog[]>(LOGS_KEY, []);
    return list.filter(l => (
      (!filter.taId || l.taId === filter.taId) &&
      (!filter.projectId || l.projectId === filter.projectId) &&
      (!filter.from || new Date(l.date) >= new Date(filter.from)) &&
      (!filter.to || new Date(l.date) <= new Date(filter.to))
    ));
  },
  async deleteLog(id: string): Promise<void> {
    const list = load<TimeLog[]>(LOGS_KEY, []);
    save(LOGS_KEY, list.filter(l => l.id !== id));
  },

  // Objectives
  async upsertObjective(obj: Omit<TAObjective, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<TAObjective> {
    const list = load<TAObjective[]>(OBJ_KEY, []);
    const now = new Date().toISOString();
    if (obj.id) {
      const idx = list.findIndex(o => o.id === obj.id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...obj, updatedAt: now } as TAObjective;
        save(OBJ_KEY, list); return list[idx];
      }
    }
    const rec: TAObjective = { id: genId('obj'), createdAt: now, updatedAt: now, ...obj } as TAObjective;
    list.push(rec); save(OBJ_KEY, list); return rec;
  },
  async listObjectives(filter: { taId?: string; projectId?: string; from?: string; to?: string } = {}): Promise<TAObjective[]> {
    const list = load<TAObjective[]>(OBJ_KEY, []);
    return list.filter(o => (
      (!filter.taId || o.taId === filter.taId) &&
      (!filter.projectId || o.projectId === filter.projectId) &&
      (!filter.from || new Date(o.periodEnd) >= new Date(filter.from)) &&
      (!filter.to || new Date(o.periodStart) <= new Date(filter.to))
    ));
  },
  async deleteObjective(id: string): Promise<void> {
    const list = load<TAObjective[]>(OBJ_KEY, []);
    save(OBJ_KEY, list.filter(o => o.id !== id));
  },

  // Aggregation
  async computeTAProjectPerformance(params: { taId: string; projectId: string; from?: string; to?: string }) {
    const { taId, projectId, from, to } = params;
    const [logs, objectives, tasksRes] = await Promise.all([
      this.listLogs({ taId, projectId, from, to }),
      this.listObjectives({ taId, projectId, from, to }),
      taskService.getTasks({ limit: 1000 })
    ]);
    const tasks = (tasksRes.tasks || []) as Task[];
    const myTasks = tasks.filter(t => t.assignedTo === taId && (!t.projectId || t.projectId === projectId));
    const completed = myTasks.filter(t => t.status === 'completed');
    const inProgress = myTasks.filter(t => t.status === 'in_progress');

    const hours = logs.reduce((s, l) => s + (l.hours || 0), 0);
    const units = logs.reduce((s, l) => s + (l.units || 0), 0);

    // Merge objectives overlapping the period
    const target = objectives.reduce((acc, o) => ({
      targetHours: (acc.targetHours || 0) + (o.targetHours || 0),
      targetUnits: (acc.targetUnits || 0) + (o.targetUnits || 0),
      targetTasks: (acc.targetTasks || 0) + (o.targetTasks || 0),
    }), { targetHours: 0, targetUnits: 0, targetTasks: 0 } as { targetHours: number; targetUnits: number; targetTasks: number });

    const attainment = {
      hoursRate: target.targetHours ? Math.min(100, Math.round((hours / target.targetHours) * 100)) : 0,
      unitsRate: target.targetUnits ? Math.min(100, Math.round((units / target.targetUnits) * 100)) : 0,
      tasksRate: target.targetTasks ? Math.min(100, Math.round((completed.length / target.targetTasks) * 100)) : 0,
    };

    return {
      hours, units,
      tasksCompleted: completed.length,
      tasksInProgress: inProgress.length,
      target,
      attainment,
      logsCount: logs.length,
    };
  },

  async computeAllPerformance(params: { from?: string; to?: string; type?: 'CATI' | 'F2F' } = {}) {
    // Admin overview: aggregate by TA and project
    const [projects, logs, objectives, tasksRes] = await Promise.all([
      projectService.getProjects(),
      this.listLogs(params),
      this.listObjectives(params),
      taskService.getTasks({ limit: 2000 })
    ]);
    const tasks = tasksRes.tasks || [];
    // Build sets
    const per: Record<string, any> = {}; // key: `${taId}:${projectId}`
    const projectNames = new Map(projects.map(p => [p.id, p.name]));
    const projectTypes = new Map(projects.map(p => [p.id, (p as any).projectType]));

    const addAgg = (taId: string, projectId: string) => {
      const key = `${taId}:${projectId}`;
      if (!per[key]) per[key] = { taId, projectId, projectName: projectNames.get(projectId) || projectId, projectType: projectTypes.get(projectId) || undefined, hours: 0, units: 0, logsCount: 0, targetHours: 0, targetUnits: 0, targetTasks: 0, tasksCompleted: 0, tasksInProgress: 0 };
      return per[key];
    };

    for (const l of logs) {
      const agg = addAgg(l.taId, l.projectId);
      agg.hours += l.hours || 0; agg.units += l.units || 0; agg.logsCount += 1;
    }
    for (const o of objectives) {
      const agg = addAgg(o.taId, o.projectId);
      agg.targetHours += o.targetHours || 0;
      agg.targetUnits += o.targetUnits || 0;
      agg.targetTasks += o.targetTasks || 0;
    }
    for (const t of tasks as Task[]) {
      if (!t.assignedTo || !t.projectId) continue;
      const agg = addAgg(t.assignedTo, t.projectId);
      if (t.status === 'completed') agg.tasksCompleted += 1;
      else if (t.status === 'in_progress') agg.tasksInProgress += 1;
    }

    // Compute rates
    Object.values(per).forEach((agg: any) => {
      agg.hoursRate = agg.targetHours ? Math.min(100, Math.round((agg.hours / agg.targetHours) * 100)) : 0;
      agg.unitsRate = agg.targetUnits ? Math.min(100, Math.round((agg.units / agg.targetUnits) * 100)) : 0;
      agg.tasksRate = agg.targetTasks ? Math.min(100, Math.round((agg.tasksCompleted / agg.targetTasks) * 100)) : 0;
    });

    let result = Object.values(per);
    if (params.type) {
      result = result.filter((agg: any) => agg.projectType === params.type);
    }
    return result;
  }
};

export default taPerformance;
