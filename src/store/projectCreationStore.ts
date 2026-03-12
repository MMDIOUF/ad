import { useEffect, useRef, useSyncExternalStore } from 'react';

export type QuotaItem = {
  id: string;
  label: string;
  value: number; // target
  category: string; // e.g., 'sexe', 'age', etc.
};

export type ProjectCreationState = {
  info: {
    name?: string;
    description?: string;
    client?: string;
    startDate?: string; // ISO date
    endDate?: string;   // ISO date
    agenciesSelected?: string[];
    rpId?: string;
    qcId?: string;
    supervisorId?: string;
  };
  quotas: QuotaItem[];
  validatedSteps: Record<number, boolean>;
  updatedAt?: number;
};

const STORAGE_KEY = 'project_creation_store_v1';

function load(): ProjectCreationState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { info: {}, quotas: [], validatedSteps: {} };
    const parsed = JSON.parse(raw);
    // sanitize
    return {
      info: parsed.info || {},
      quotas: Array.isArray(parsed.quotas) ? parsed.quotas : [],
      validatedSteps: parsed.validatedSteps || {},
      updatedAt: parsed.updatedAt || Date.now(),
    } as ProjectCreationState;
  } catch {
    return { info: {}, quotas: [], validatedSteps: {} };
  }
}

function save(s: ProjectCreationState) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
}

// Simple store with subscription
let state: ProjectCreationState = load();
const listeners = new Set<() => void>();

function setState(patch: Partial<ProjectCreationState> | ((prev: ProjectCreationState) => ProjectCreationState)) {
  const next = typeof patch === 'function' ? (patch as any)(state) : { ...state, ...patch };
  state = { ...next, updatedAt: Date.now() } as ProjectCreationState;
  save(state);
  listeners.forEach(l => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getProjectCreationState(): ProjectCreationState { return state; }
export function updateProjectCreationState(patch: Partial<ProjectCreationState> | ((prev: ProjectCreationState) => ProjectCreationState)) { setState(patch); }
export function resetProjectCreationState() { setState({ info: {}, quotas: [], validatedSteps: {} }); }

export function useProjectCreationStore<T>(selector: (s: ProjectCreationState) => T): T {
  const getSnapshot = () => selector(state);
  const subscribeWrapper = (cb: () => void) => subscribe(cb);
  return useSyncExternalStore(subscribeWrapper, getSnapshot, getSnapshot);
}

// Helpers
export function upsertQuota(item: QuotaItem) {
  setState(prev => {
    const idx = prev.quotas.findIndex(q => q.id === item.id);
    const quotas = [...prev.quotas];
    if (idx === -1) quotas.push(item); else quotas[idx] = item;
    return { ...prev, quotas };
  });
}

export function removeQuota(id: string) {
  setState(prev => ({ ...prev, quotas: prev.quotas.filter(q => q.id !== id) }));
}

export function addQuota(label: string, value: number, category: string): QuotaItem {
  const id = `${category}:${label}:${Math.random().toString(36).slice(2,7)}`;
  const item: QuotaItem = { id, label, value, category };
  upsertQuota(item);
  return item;
}

export function setInfo(patch: Partial<ProjectCreationState['info']>) {
  setState(prev => ({ ...prev, info: { ...prev.info, ...patch } }));
}

export function setStepValidated(step: number, value: boolean) {
  setState(prev => ({ ...prev, validatedSteps: { ...prev.validatedSteps, [step]: value } }));
}
