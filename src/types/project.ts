export type ProjectStatus = 'active' | 'on_hold' | 'archived';

export interface Project {
  id: string;
  name: string;
  description?: string;
  client?: string;
  startDate: string; // ISO date
  endDate?: string;  // ISO date
  status: ProjectStatus;
  projectType: 'CATI' | 'F2F';
  approved?: boolean; // requires admin/master validation to become true
  createdBy?: string; // user id of creator
  isPrivate?: boolean;
  managerId?: string;
  members?: string[]; // user IDs
  assignedTAs?: string[]; // TA user IDs explicitly assigned
  agencies?: string[]; // agences concernées
  quotasInitial?: Record<string, number>; // quotas cibles
  quotaVariable?: string; // variable utilisée pour les quotas
  quotasActuals?: Record<string, number>; // réalisations (agrégées)
  quotasMeta?: QuotaItemMeta[]; // détails facultatifs par quota (ex: groupe social)
  // DGAP mission fields
  referenceCode?: string;
  missionType?: string;
  priority?: string;
  drap?: string;
  establishment?: string;
  establishmentType?: string;
  establishmentCapacity?: string;
  submittedAt?: string;
  validatedAt?: string;
  closedAt?: string;
  legalBasis?: string;
  missionScope?: string;
  operationalAxis?: string;
  detentionContext?: string;
  createdAt: string;  // ISO datetime
  updatedAt: string;  // ISO datetime
}

export interface CreateProjectInput {
  name: string;
  description?: string;
  client?: string;
  startDate: string; // ISO date
  endDate?: string;  // ISO date
  status: ProjectStatus;
  projectType: 'CATI' | 'F2F';
  isPrivate?: boolean;
  managerId?: string;
  members?: string[];
  agencies?: string[];
  quotasInitial?: Record<string, number> | undefined;
  quotasMeta?: QuotaItemMeta[] | undefined;
  // DGAP mission fields
  referenceCode?: string;
  missionType?: string;
  priority?: string;
  drap?: string;
  establishment?: string;
  establishmentType?: string;
  establishmentCapacity?: string;
  submittedAt?: string;
  validatedAt?: string;
  closedAt?: string;
  legalBasis?: string;
  missionScope?: string;
  operationalAxis?: string;
  detentionContext?: string;
}

export type ColumnType = 'string' | 'number' | 'date' | 'boolean';

export interface ColumnMappingItem {
  source: string;          // column name in file
  target?: string;         // optional rename
  type: ColumnType;
  isKey?: boolean;         // unique identifier column
  isQuotaVar?: boolean;    // whether used to compute quotas
  ignore?: boolean;        // if true, ignore this column in processing
}

export interface ColumnMapping {
  items: ColumnMappingItem[];
}

export type ImportJobStatus = 'pending' | 'running' | 'processing' | 'success' | 'completed' | 'failed' | 'canceled';

export interface ImportJob {
  id: string;
  projectId: string;
  status: ImportJobStatus;
  progress: number; // 0..100
  message?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UploadSession {
  id: string;
  projectId: string;
  chunkSize: number;
  receivedBytes: number;
}

export interface ProjectQuotaRow {
  label: string;
  target: number;
  actual: number;
  raf: number; // target - actual
}

export interface ProjectSummary {
  rows: ProjectQuotaRow[];
  totals: { target: number; actual: number; raf: number };
  exceeded: string[]; // labels where actual > target
}

export interface QuotaItemMeta {
  label: string;
  target: number;
  socialGroup?: string;
  socialCategory?: string;
}
