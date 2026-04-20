import apiClient from './config';
import type { CreateProjectInput, Project, ColumnMapping, ImportJob, UploadSession, ProjectSummary } from '@/types/project';

export interface StartUploadResponse extends UploadSession {}
export interface UploadChunkResponse { sessionId: string; receivedBytes: number }
export interface CompleteUploadResponse { sessionId: string; success: boolean }
export interface StartImportResponse extends ImportJob {}
export interface ImportStatusResponse extends ImportJob {}

const base = {
  projects: '/projects',
  uploads: '/uploads',
  imports: '/imports',
};

export const projectService = {
  async createProject(data: CreateProjectInput): Promise<Project> {
    return apiClient<Project>(`${base.projects}`,{ method:'POST', body: data });
  },
  async approveProject(projectId: string): Promise<Project> {
    return apiClient<Project>(`${base.projects}/${projectId}/approve`, { method: 'POST' });
  },
  async submitProject(projectId: string): Promise<{ success: boolean; submittedAt?: string | null }> {
    return apiClient<{ success: boolean; submittedAt?: string | null }>(`${base.projects}/${projectId}/submit`, { method: 'POST' });
  },
  async holdProject(projectId: string): Promise<{ success: boolean; status: string }> {
    return apiClient<{ success: boolean; status: string }>(`${base.projects}/${projectId}/hold`, { method: 'POST' });
  },
  async closeProject(projectId: string): Promise<{ success: boolean; closedAt?: string | null }> {
    return apiClient<{ success: boolean; closedAt?: string | null }>(`${base.projects}/${projectId}/close`, { method: 'POST' });
  },
  async archiveProject(projectId: string): Promise<{ success: boolean; status: string }> {
    return apiClient<{ success: boolean; status: string }>(`${base.projects}/${projectId}/archive`, { method: 'POST' });
  },
  async assignTA(projectId: string, taId: string, taType?: 'CATI'|'F2F'): Promise<{ success: boolean; project: Project }>{
    return apiClient<{ success: boolean; project: Project }>(`${base.projects}/${projectId}/assign`, { method: 'POST', body: { taId, taType } });
  },
  async revokeTA(projectId: string, taId: string): Promise<{ success: boolean; project: Project }>{
    return apiClient<{ success: boolean; project: Project }>(`${base.projects}/${projectId}/revoke`, { method: 'POST', body: { taId } });
  },

  // Catalogs
  async getClients(): Promise<string[]> {
    return apiClient<string[]>(`/catalog/clients`);
  },
  async getAgencies(): Promise<string[]> {
    return apiClient<string[]>(`/catalog/agencies`);
  },
  async getSocialGroups(): Promise<string[]> {
    return apiClient<string[]>(`/catalog/social-groups`);
  },
  async getSocialCategories(): Promise<string[]> {
    return apiClient<string[]>(`/catalog/social-categories`);
  },
  async addClient(name: string): Promise<{ success: boolean; value: string; items: string[] }>{
    return apiClient<{ success: boolean; value: string; items: string[] }>(`/catalog/clients`, { method: 'POST', body: { name } });
  },
  async addAgency(name: string): Promise<{ success: boolean; value: string; items: string[] }>{
    return apiClient<{ success: boolean; value: string; items: string[] }>(`/catalog/agencies`, { method: 'POST', body: { name } });
  },
  async addSocialGroup(name: string): Promise<{ success: boolean; value: string; items: string[] }>{
    return apiClient<{ success: boolean; value: string; items: string[] }>(`/catalog/social-groups`, { method: 'POST', body: { name } });
  },
  async addSocialCategory(name: string): Promise<{ success: boolean; value: string; items: string[] }>{
    return apiClient<{ success: boolean; value: string; items: string[] }>(`/catalog/social-categories`, { method: 'POST', body: { name } });
  },
  async getProjectById(id: string): Promise<Project> {
    return apiClient<Project>(`${base.projects}/${id}`);
  },
  async getProjects(): Promise<Project[]> {
    return apiClient<Project[]>(`${base.projects}`);
  },
  async updateProject(id: string, patch: Partial<Project>): Promise<Project> {
    return apiClient<Project>(`${base.projects}/${id}`, { method: 'PUT', body: patch });
  },
  async deleteProject(id: string): Promise<{ success: boolean }> {
    return apiClient<{ success: boolean }>(`${base.projects}/${id}`, { method: 'DELETE' });
  },

  // Summary with optional filters (agency, from, to, service)
  async getProjectSummary(projectId: string, params: { agency?: string; from?: string; to?: string; service?: string } = {}): Promise<ProjectSummary> {
    const qs = new URLSearchParams();
    if (params.agency) qs.set('agency', params.agency);
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    if (params.service) qs.set('service', params.service);
    const q = qs.toString();
    const url = q ? `${base.projects}/${projectId}/summary?${q}` : `${base.projects}/${projectId}/summary`;
    return apiClient<ProjectSummary>(url);
  },

  // Upload résumable
  async startUpload(projectId: string, chunkSize: number): Promise<StartUploadResponse> {
    return apiClient<StartUploadResponse>(`${base.uploads}/sessions`, { method:'POST', body: { projectId, chunkSize } });
  },
  async uploadChunk(sessionId: string, chunk: Blob): Promise<UploadChunkResponse> {
    const form = new FormData();
    form.append('chunk', chunk);
    return apiClient<UploadChunkResponse>(`${base.uploads}/sessions/${sessionId}/chunk`, { method:'POST', body: form });
  },
  async completeUpload(sessionId: string): Promise<{ sessionId: string; success: boolean }>{
    return apiClient<{ sessionId: string; success: boolean }>(`${base.uploads}/sessions/${sessionId}/complete`, { method: 'POST' });
  },
  async getUploadedColumns(sessionId: string): Promise<{ columns: string[] }>{
    return apiClient<{ columns: string[] }>(`${base.uploads}/sessions/${sessionId}/columns`);
  },

  // Columns for a project (after upload is completed)
  async getProjectColumns(projectId: string): Promise<{ columns: string[] }>{
    return apiClient<{ columns: string[] }>(`${base.projects}/${projectId}/columns`);
  },

  // Import
  async startImport(projectId: string, mapping: ColumnMapping, source: 'upload' | 'json', payload?: any): Promise<StartImportResponse> {
    return apiClient<StartImportResponse>(`${base.imports}`, { method:'POST', body: { projectId, mapping, source, payload } });
  },
  async getImportStatus(jobId: string): Promise<ImportStatusResponse> {
    return apiClient<ImportStatusResponse>(`${base.imports}/${jobId}/status`);
  },
  async cancelImport(jobId: string): Promise<ImportStatusResponse> {
    return apiClient<ImportStatusResponse>(`${base.imports}/${jobId}/cancel`, { method:'POST' });
  },
  async retryImport(jobId: string): Promise<ImportStatusResponse> {
    return apiClient<ImportStatusResponse>(`${base.imports}/${jobId}/retry`, { method:'POST' });
  },
};

export default projectService;
