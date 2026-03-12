import { http, HttpResponse } from 'msw';
import * as XLSX from 'xlsx';
import { API_URL } from '@/config/constants';
import type { Project, CreateProjectInput, UploadSession, ImportJob, ColumnMapping, ProjectSummary } from '@/types/project';

// In-memory stores for dev (with localStorage persistence)
const PROJECTS_KEY = 'mock_projects_v1';
function loadProjects(): Project[] {
  try { const raw = localStorage.getItem(PROJECTS_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}
function saveProjects(list: Project[]) { try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(list)); } catch {} }
let projects: Project[] = loadProjects();
const uploadSessions: Record<string, UploadSession & { data?: Uint8Array }> = {};
const importJobs: Record<string, ImportJob & { payload?: any; mapping?: ColumnMapping }> = {};

const makeId = (p: string) => `${p}-${Date.now()}-${Math.random().toString(36).slice(2,6)}`;

const catalogs = {
  clients: ['Orange', 'Free', 'YAS', 'MTV', 'MTN', 'Canal+', 'Moov Africa', 'Société Générale'],
  agencies: ['Dakar', 'Thiès', 'St-Louis', 'Kaolack', 'Ziguinchor', 'Tambacounda'],
  socialGroups: ['Groupe A', 'Groupe B', 'Groupe C', 'Etudiants', 'Actifs', 'Retraités'],
  socialCategories: ['CSP+','CSP','CSP-','Rural','Urbain'],
};

// Minimal IndexedDB helpers (usable in Service Worker)
const dbName = 'uploads-db-v1';
const storeName = 'datasets';
function idbOpen(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(storeName)) db.createObjectStore(storeName);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}
async function idbPut(key: string, value: any): Promise<boolean> {
  const db = await idbOpen();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch { resolve(false); }
  });
}
async function idbGet<T>(key: string): Promise<T | null> {
  const db = await idbOpen();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T) || null);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

// In-memory fallback summary
const projectDatasets: Record<string, { columns: string[]; size: number; ts: string }> = {};

export const projectHandlers = [
  // Catalogs (GET)
  http.get(`${API_URL}/catalog/clients`, async () => HttpResponse.json(catalogs.clients)),
  http.get(`${API_URL}/catalog/agencies`, async () => HttpResponse.json(catalogs.agencies)),
  http.get(`${API_URL}/catalog/social-groups`, async () => HttpResponse.json(catalogs.socialGroups)),
  http.get(`${API_URL}/catalog/social-categories`, async () => HttpResponse.json(catalogs.socialCategories)),
  // Catalogs (POST add item)
  http.post(`${API_URL}/catalog/clients`, async ({ request }) => {
    const { name } = await request.json() as { name: string };
    const n = String(name || '').trim(); if (!n) return HttpResponse.json({ success: false }, { status: 400 });
    if (!catalogs.clients.includes(n)) catalogs.clients.push(n);
    return HttpResponse.json({ success: true, value: n, items: catalogs.clients });
  }),

  // Columns by project (after completion, from persistent store)
  http.get(`${API_URL}/projects/:id/columns`, async ({ params }) => {
    const pid = String(params.id);
    // Try in-memory first
    if (projectDatasets[pid]) {
      return HttpResponse.json({ columns: projectDatasets[pid].columns });
    }
    // Fallback to IndexedDB
    try {
      const rec = await idbGet<{ buf: ArrayBuffer; summary: { columns: string[] } }>(`dataset:${pid}`);
      if (rec && rec.summary?.columns) return HttpResponse.json({ columns: rec.summary.columns });
    } catch {}
    return HttpResponse.json({ message: 'Not found' }, { status: 404 });
  }),
  http.post(`${API_URL}/catalog/agencies`, async ({ request }) => {
    const { name } = await request.json() as { name: string };
    const n = String(name || '').trim(); if (!n) return HttpResponse.json({ success: false }, { status: 400 });
    if (!catalogs.agencies.includes(n)) catalogs.agencies.push(n);
    return HttpResponse.json({ success: true, value: n, items: catalogs.agencies });
  }),
  http.post(`${API_URL}/catalog/social-groups`, async ({ request }) => {
    const { name } = await request.json() as { name: string };
    const n = String(name || '').trim(); if (!n) return HttpResponse.json({ success: false }, { status: 400 });
    if (!catalogs.socialGroups.includes(n)) catalogs.socialGroups.push(n);
    return HttpResponse.json({ success: true, value: n, items: catalogs.socialGroups });
  }),
  http.post(`${API_URL}/catalog/social-categories`, async ({ request }) => {
    const { name } = await request.json() as { name: string };
    const n = String(name || '').trim(); if (!n) return HttpResponse.json({ success: false }, { status: 400 });
    if (!catalogs.socialCategories.includes(n)) catalogs.socialCategories.push(n);
    return HttpResponse.json({ success: true, value: n, items: catalogs.socialCategories });
  }),
  // Create project with approval/type checks
  http.post(`${API_URL}/projects`, async ({ request }) => {
    const body = await request.json() as CreateProjectInput;
    const headers = request.headers;
    const userId = headers.get('x-user-id') || '';
    const userRole = headers.get('x-user-role') || '';
    const allowedType = (headers.get('x-allowed-project-type') || 'CATI').toUpperCase();
    const projectType = (body as any).projectType === 'F2F' ? 'F2F' : 'CATI';

    // Only Admin/Super Admin/Superviseur/Chef de projet/Quality Control can create
    const canCreate = ['Super Admin','Admin','Superviseur','Chef de projet','Quality Control'].includes(userRole);
    if (!canCreate) {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    // Non-admin creators must respect their allowed project type
    if (!['Super Admin','Admin'].includes(userRole) && allowedType !== projectType) {
      return HttpResponse.json({ message: 'Project type not allowed for creator' }, { status: 403 });
    }

    const now = new Date().toISOString();
    const project: Project = {
      id: makeId('prj'),
      name: body.name,
      description: body.description,
      client: body.client,
      startDate: body.startDate,
      endDate: body.endDate,
      status: body.status || 'active',
      projectType,
      approved: ['Super Admin','Admin'].includes(userRole),
      createdBy: userId || undefined,
      isPrivate: body.isPrivate,
      managerId: body.managerId,
      members: body.members || [],
      assignedTAs: [],
      agencies: body.agencies || [],
      quotasInitial: body.quotasInitial || {},
      quotaVariable: undefined,
      quotasActuals: {},
      quotasMeta: body.quotasMeta || [],
      createdAt: now,
      updatedAt: now,
    };
    projects.push(project);
    try { saveProjects(projects); } catch {}
    return HttpResponse.json(project);
  }),

  // Get projects (role/type/assignment filtered)
  http.get(`${API_URL}/projects`, async ({ request }) => {
    const headers = request.headers;
    const userId = headers.get('x-user-id') || '';
    const userRole = headers.get('x-user-role') || '';
    const allowedType = (headers.get('x-allowed-project-type') || 'CATI').toUpperCase();

    const isAdmin = ['Super Admin','Admin'].includes(userRole);
    if (isAdmin) {
      return HttpResponse.json(projects);
    }

    const byType = projects.filter(p => (p.projectType || 'CATI').toUpperCase() === allowedType);

    if (userRole === 'Téléopérateur' || userRole === 'TA') {
      const visible = byType.filter(p => p.approved === true && Array.isArray(p.assignedTAs) && p.assignedTAs.includes(userId));
      return HttpResponse.json(visible);
    }

    if (['Superviseur','Quality Control','Chef de projet'].includes(userRole)) {
      const visible = byType.filter(p => p.approved === true);
      return HttpResponse.json(visible);
    }

    // Default fallback: nothing
    return HttpResponse.json([]);
  }),

  // Get project by id
  http.get(`${API_URL}/projects/:id`, async ({ params }) => {
    const p = projects.find(x => x.id === params.id);
    if (!p) return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    return HttpResponse.json(p);
  }),

  // Approve project (Admin/Super Admin)
  http.post(`${API_URL}/projects/:id/approve`, async ({ params, request }) => {
    const headers = request.headers;
    const userRole = headers.get('x-user-role') || '';
    if (!['Super Admin','Admin'].includes(userRole)) {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    const id = String(params.id);
    const idx = projects.findIndex(x => x.id === id);
    if (idx === -1) return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    projects[idx].approved = true;
    projects[idx].updatedAt = new Date().toISOString();
    try { saveProjects(projects); } catch {}
    return HttpResponse.json(projects[idx]);
  }),

  // Assign TA to project (Admin only)
  http.post(`${API_URL}/projects/:id/assign`, async ({ params, request }) => {
    const headers = request.headers;
    const userRole = headers.get('x-user-role') || '';
    if (!['Super Admin','Admin'].includes(userRole)) {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    const id = String(params.id);
    const p = projects.find(x => x.id === id);
    if (!p) return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    const { taId, taType } = await request.json() as { taId: string; taType?: 'CATI'|'F2F' };
    if (!taId) return HttpResponse.json({ message: 'taId required' }, { status: 400 });
    if (taType && taType !== p.projectType) {
      return HttpResponse.json({ message: 'TA type mismatch with project type' }, { status: 400 });
    }
    p.assignedTAs = Array.from(new Set([...(p.assignedTAs || []), taId]));
    p.updatedAt = new Date().toISOString();
    try { saveProjects(projects); } catch {}
    return HttpResponse.json({ success: true, project: p });
  }),

  // Revoke TA from project (Admin only)
  http.post(`${API_URL}/projects/:id/revoke`, async ({ params, request }) => {
    const headers = request.headers;
    const userRole = headers.get('x-user-role') || '';
    if (!['Super Admin','Admin'].includes(userRole)) {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    const id = String(params.id);
    const p = projects.find(x => x.id === id);
    if (!p) return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    const { taId } = await request.json() as { taId: string };
    if (!taId) return HttpResponse.json({ message: 'taId required' }, { status: 400 });
    p.assignedTAs = (p.assignedTAs || []).filter(x => x !== taId);
    p.updatedAt = new Date().toISOString();
    try { saveProjects(projects); } catch {}
    return HttpResponse.json({ success: true, project: p });
  }),

  // Project summary with optional filters
  http.get(`${API_URL}/projects/:id/summary`, async ({ params, request }) => {
    const p = projects.find(x => x.id === params.id);
    if (!p) return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    const url = new URL(request.url);
    const agency = url.searchParams.get('agency') || '';
    const from = url.searchParams.get('from') || '';
    const to = url.searchParams.get('to') || '';
    // const service = url.searchParams.get('service') || '';

    const initial = p.quotasInitial || {};
    const actuals = p.quotasActuals || {};
    const labels = Array.from(new Set([...Object.keys(initial), ...Object.keys(actuals)]));

    // Agency factor: split evenly across agencies when filtered
    let agencyFactor = 1;
    if (agency) {
      if (!p.agencies || !p.agencies.includes(agency)) {
        agencyFactor = 0;
      } else {
        const n = p.agencies.length || 1;
        agencyFactor = 1 / n;
      }
    }

    // Period factor: proportion of overlap of [from,to] within [startDate,endDate]
    const projStart = Date.parse(p.startDate);
    const projEnd = p.endDate ? Date.parse(p.endDate) : Date.now();
    let useFrom = from ? Date.parse(from) : projStart;
    let useTo = to ? Date.parse(to) : projEnd;
    if (isNaN(useFrom)) useFrom = projStart;
    if (isNaN(useTo)) useTo = projEnd;
    if (useFrom > useTo) { useFrom = 0; useTo = 0; }
    const totalDur = Math.max(1, projEnd - projStart);
    const interStart = Math.max(projStart, useFrom);
    const interEnd = Math.min(projEnd, useTo);
    const overlap = Math.max(0, interEnd - interStart);
    const periodFactor = Math.max(0, Math.min(1, overlap / totalDur));

    const factor = agencyFactor * periodFactor;

    const rows = labels.map(label => {
      const target = Math.round((initial[label] || 0) * factor);
      const actual = Math.round((actuals[label] || 0) * factor);
      const raf = target - actual;
      return { label, target, actual, raf };
    }).sort((a,b) => a.label.localeCompare(b.label));

    const totals = rows.reduce((acc, r) => ({
      target: acc.target + r.target,
      actual: acc.actual + r.actual,
      raf: acc.raf + r.raf,
    }), { target: 0, actual: 0, raf: 0 });
    const exceeded = rows.filter(r => r.actual > r.target).map(r => r.label);

    const summary: ProjectSummary = { rows, totals, exceeded };
    return HttpResponse.json(summary);
  }),

  // Update project (role/type guarded)
  http.put(`${API_URL}/projects/:id`, async ({ params, request }) => {
    const id = String(params.id);
    const idx = projects.findIndex(x => x.id === id);
    if (idx === -1) return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    const headers = request.headers;
    const userRole = headers.get('x-user-role') || '';
    const allowedType = (headers.get('x-allowed-project-type') || 'CATI').toUpperCase();
    const p = projects[idx];
    const isAdmin = ['Super Admin','Admin'].includes(userRole);
    const canRole = isAdmin || ['Superviseur','Chef de projet','Quality Control'].includes(userRole);
    if (!canRole) {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    if (!isAdmin && (p.projectType || 'CATI').toUpperCase() !== allowedType) {
      return HttpResponse.json({ message: 'Type mismatch' }, { status: 403 });
    }
    const patch = await request.json() as Partial<Project>;
    const updated = { ...p, ...patch, updatedAt: new Date().toISOString() } as Project;
    projects[idx] = updated;
    try { saveProjects(projects); } catch {}
    return HttpResponse.json(updated);
  }),

  // Delete project
  http.delete(`${API_URL}/projects/:id`, async ({ params }) => {
    const id = String(params.id);
    const idx = projects.findIndex(x => x.id === id);
    if (idx === -1) return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    projects.splice(idx, 1);
    try { saveProjects(projects); } catch {}
    return HttpResponse.json({ success: true });
  }),

  // Start upload session (requires approval and role/type)
  http.post(`${API_URL}/uploads/sessions`, async ({ request }) => {
    const { projectId, chunkSize } = await request.json() as { projectId: string; chunkSize: number };
    const p = projects.find(pr => pr.id === projectId);
    if (!p) return HttpResponse.json({ message: 'Project not found' }, { status: 404 });
    const headers = request.headers;
    const userRole = headers.get('x-user-role') || '';
    const userId = headers.get('x-user-id') || '';
    const allowedType = (headers.get('x-allowed-project-type') || 'CATI').toUpperCase();
    const isAdmin = ['Super Admin','Admin'].includes(userRole);
    const isCreator = !!userId && p.createdBy === userId;
    if (!p.approved && !isAdmin && !isCreator) {
      return HttpResponse.json({ message: 'Project not approved' }, { status: 409 });
    }
    const canRole = isAdmin || ['Superviseur','Chef de projet','Quality Control'].includes(userRole);
    if (!canRole) {
      return HttpResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    if (!isAdmin && (p.projectType || 'CATI').toUpperCase() !== allowedType) {
      return HttpResponse.json({ message: 'Type mismatch' }, { status: 403 });
    }
    const id = makeId('up');
    uploadSessions[id] = { id, projectId, chunkSize, receivedBytes: 0, data: new Uint8Array() };
    return HttpResponse.json(uploadSessions[id]);
  }),

  // Receive chunk
  http.post(`${API_URL}/uploads/sessions/:id/chunk`, async ({ params, request }) => {
    const id = String(params.id);
    const sess = uploadSessions[id];
    if (!sess) return HttpResponse.json({ message: 'Session not found' }, { status: 404 });
    const form = await request.formData();
    const file = form.get('chunk') as File | null;
    if (!file) return HttpResponse.json({ message: 'No chunk' }, { status: 400 });
    const buf = new Uint8Array(await file.arrayBuffer());
    // Append
    const merged = new Uint8Array((sess.data?.length || 0) + buf.length);
    if (sess.data) merged.set(sess.data, 0);
    merged.set(buf, sess.data?.length || 0);
    sess.data = merged;
    sess.receivedBytes += buf.length;
    return HttpResponse.json({ sessionId: id, receivedBytes: sess.receivedBytes });
  }),

  // Complete upload
  http.post(`${API_URL}/uploads/sessions/:id/complete`, async ({ params }) => {
    const id = String(params.id);
    const sess = uploadSessions[id];
    if (!sess) return HttpResponse.json({ message: 'Session not found' }, { status: 404 });
    // Persist dataset by projectId
    try {
      const buf = sess.data ? sess.data.buffer.slice(sess.data.byteOffset, sess.data.byteOffset + sess.data.byteLength) : new ArrayBuffer(0);
      // Extract columns (first row for Excel or CSV fallback)
      let columns: string[] = [];
      try {
        const wb = XLSX.read(buf, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
        const header: string[] = [];
        if (range) {
          const R = range.s.r; // first row
          for (let C = range.s.c; C <= range.e.c; C++) {
            const cell = ws[XLSX.utils.encode_cell({ r: R, c: C })];
            header.push(String(cell?.v ?? `col_${C+1}`));
          }
        }
        columns = header;
      } catch {
        // CSV fallback
        const text = new TextDecoder('utf-8').decode(new Uint8Array(buf));
        const firstLine = (text.split(/\r?\n/)[0] || '').trim();
        if (firstLine) {
          const sep = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
          columns = firstLine.split(sep).map((s) => s.replace(/^"|"$/g, '').trim());
        }
      }
      const summary = { columns, size: sess.receivedBytes, ts: new Date().toISOString() };
      projectDatasets[sess.projectId] = summary;
      // Persist full binary + columns in IndexedDB under key projectId
      await idbPut(`dataset:${sess.projectId}`, { buf, summary });
    } catch {}
    return HttpResponse.json({ sessionId: id, success: true });
  }),

  // Extract columns from uploaded file (server-side parse)
  http.get(`${API_URL}/uploads/sessions/:id/columns`, async ({ params }) => {
    const id = String(params.id);
    const sess = uploadSessions[id];
    if (!sess || !sess.data) return HttpResponse.json({ message: 'Session not found' }, { status: 404 });
    try {
      const buf = sess.data.buffer.slice(sess.data.byteOffset, sess.data.byteOffset + sess.data.byteLength);
      let columns: string[] = [];
      try {
        const wb = XLSX.read(buf, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
        const header: string[] = [];
        if (range) {
          const R = range.s.r; // first row
          for (let C = range.s.c; C <= range.e.c; C++) {
            const cell = ws[XLSX.utils.encode_cell({ r: R, c: C })];
            header.push(String(cell?.v ?? `col_${C+1}`));
          }
        }
        columns = header;
      } catch (e) {
        // Fallback for CSV-like buffers: decode first line
        const text = new TextDecoder('utf-8').decode(new Uint8Array(buf));
        const firstLine = (text.split(/\r?\n/)[0] || '').trim();
        if (firstLine) {
          const sep = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
          columns = firstLine.split(sep).map((s) => s.replace(/^"|"$/g, '').trim());
        }
      }
      return HttpResponse.json({ columns });
    } catch (e: any) {
      return HttpResponse.json({ message: e?.message || 'Parse error' }, { status: 500 });
    }
  }),

  // Start import job (requires project approved)
  http.post(`${API_URL}/imports`, async ({ request }) => {
    const { projectId, mapping, source, payload } = await request.json() as { projectId: string; mapping: ColumnMapping; source: 'upload'|'json'; payload?: any };
    const proj = projects.find(p => p.id === projectId);
    if (!proj) return HttpResponse.json({ message: 'Project not found' }, { status: 404 });
    if (!proj.approved) return HttpResponse.json({ message: 'Project not approved' }, { status: 409 });
    const id = makeId('job');
    const now = new Date().toISOString();
    importJobs[id] = { id, projectId, status: 'pending', progress: 0, createdAt: now, updatedAt: now, payload, mapping } as any;
    // Simulate async processing progression
    setTimeout(() => { const j = importJobs[id]; if (j) { j.status = 'running'; j.progress = 10; j.updatedAt = new Date().toISOString(); } }, 400);
    setTimeout(() => { const j = importJobs[id]; if (j) { j.status = 'processing'; j.progress = 55; j.updatedAt = new Date().toISOString(); } }, 1200);
    setTimeout(() => { const j = importJobs[id]; if (j) { j.status = 'success'; j.progress = 100; j.updatedAt = new Date().toISOString(); } }, 2500);
    setTimeout(() => {
      const j = importJobs[id];
      if (j && j.status === 'success') {
        // Update project quotasActuals using mapping or default distribution
        const prj = projects.find(p => p.id === j.projectId);
        if (prj) {
          // Pick a quota variable: first mapping item marked isQuotaVar or undefined
          const quotaVar = j.mapping?.items.find(it => it.isQuotaVar && !it.ignore)?.target || j.mapping?.items.find(it => it.isQuotaVar && !it.ignore)?.source;
          prj.quotaVariable = quotaVar;
          // Build a simple distribution
          let dist: Record<string, number> = {};
          if (quotaVar) {
            // If client provided a summary in payload, use the first one
            const sum = j.payload?.quotaSummary?.[quotaVar];
            if (sum && typeof sum === 'object') {
              dist = sum;
            } else {
              // Default mock distribution
              if (/sexe|genre|gender|sex/i.test(quotaVar)) {
                dist = { Homme: 120, Femme: 80 };
              } else if (/region|wilaya|dept|departement/i.test(quotaVar)) {
                dist = { Nord: 70, Sud: 50, Est: 40, Ouest: 40 };
              } else {
                dist = { A: 60, B: 90, C: 50 };
              }
            }
          }
          prj.quotasActuals = dist;
          prj.updatedAt = new Date().toISOString();
          try { saveProjects(projects); } catch {}
        }
        j.status = 'completed';
        j.updatedAt = new Date().toISOString();
      }
    }, 3500);
    return HttpResponse.json(importJobs[id]);
  }),

  // Get job status
  http.get(`${API_URL}/imports/:id/status`, async ({ params }) => {
    const id = String(params.id);
    const j = importJobs[id];
    if (!j) return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    return HttpResponse.json(j);
  }),

  // Cancel job
  http.post(`${API_URL}/imports/:id/cancel`, async ({ params }) => {
    const id = String(params.id);
    const j = importJobs[id];
    if (!j) return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    if (['completed','failed'].includes(j.status)) return HttpResponse.json(j);
    j.status = 'canceled';
    j.updatedAt = new Date().toISOString();
    return HttpResponse.json(j);
  }),

  // Retry job
  http.post(`${API_URL}/imports/:id/retry`, async ({ params }) => {
    const id = String(params.id);
    const j = importJobs[id];
    if (!j) return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    j.status = 'pending';
    j.progress = 0;
    j.updatedAt = new Date().toISOString();
    // Restart timeline
    setTimeout(() => { const jj = importJobs[id]; if (jj) { jj.status = 'running'; jj.progress = 10; jj.updatedAt = new Date().toISOString(); } }, 400);
    setTimeout(() => { const jj = importJobs[id]; if (jj) { jj.status = 'processing'; jj.progress = 55; jj.updatedAt = new Date().toISOString(); } }, 1200);
    setTimeout(() => { const jj = importJobs[id]; if (jj) { jj.status = 'success'; jj.progress = 100; jj.updatedAt = new Date().toISOString(); } }, 2500);
    setTimeout(() => { const jj = importJobs[id]; if (jj && jj.status === 'success') { jj.status = 'completed'; jj.updatedAt = new Date().toISOString(); } }, 3500);
    return HttpResponse.json(j);
  }),
];
