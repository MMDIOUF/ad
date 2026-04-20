/**
 * @file src/types/api.ts
 * Contrats de type pour les réponses API du backend DGAP.
 * Ces interfaces reflètent CE QUE LE BACKEND RETOURNE RÉELLEMENT
 * (voir server/routes/authPassword.js et les autres routes Express).
 *
 * Principe : le frontend ne doit JAMAIS présumer de données d'autorisation
 * venant de son propre storage ; tout vient du JWT décodé côté serveur.
 */

import type { UserRole } from './auth';
import type { Project, ImportJob, ImportJobStatus } from './project';
import type { Task } from '@/services/api/taskService';

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

/**
 * Payload encodé dans le JWT par le backend (voir jwt.sign dans authPassword.js).
 * Le frontend NE DOIT PAS s'y fier directement ; il appartient au backend
 * de valider le token sur chaque requête protégée.
 */
export interface JwtPayload {
  userId: number | string;
  role: UserRole;
  email: string | null;
  /** Durée standard : iat/exp injectés par jsonwebtoken */
  iat?: number;
  exp?: number;
}

/**
 * Objet utilisateur retourné dans la réponse POST /auth/login.
 * Source : authPassword.js → res.json({ token, user: { ... } })
 */
export interface AuthUserPayload {
  id: number | string;
  email: string | null;
  /** Prénom + Nom (alias de full_name côté DB) */
  fullName: string;
  /** Champ snake_case renvoyé en doublon par le backend pour compatibilité */
  full_name?: string;
  role: UserRole;
  /** Identifiant de connexion alphanumérique (ex: login_id en DB) */
  login_id?: string | null;
  /** Code téléopérateur numérique 4 chiffres */
  teleop_code?: string | null;
  /** Matricule professionnel DGAP généré automatiquement (ex: DGAP-TM-DIR-0042) */
  external_id?: string | null;
  /** Token QR pour authentification secondaire */
  qr_token?: string | null;
  /** MFA activé ou non */
  mfaEnabled: boolean;
}

/**
 * Réponse complète de POST /auth/login.
 */
export interface AuthLoginResponse {
  token: string;
  user: AuthUserPayload;
}

/**
 * Réponse de POST /auth/refresh-token.
 */
export interface AuthRefreshResponse {
  token: string;
}

/**
 * Réponse de POST /auth/password/change.
 */
export interface AuthPasswordChangeResponse {
  success: boolean;
  message: string;
}

/**
 * Réponse de POST /auth/mfa/toggle.
 */
export interface AuthMfaToggleResponse {
  success: boolean;
  mfaEnabled: boolean;
  message: string;
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

/**
 * Un utilisateur tel que retourné par GET /users et GET /users/:id.
 * Correspond à la sélection SQL dans la table `users`.
 */
export interface UserItem {
  id: number | string;
  email: string | null;
  full_name: string;
  /** Alias camelCase que le backend peut aussi renvoyer */
  fullName?: string;
  role: UserRole;
  status: 'active' | 'inactive' | 'pending';
  login_id?: string | null;
  teleop_code?: string | null;
  external_id?: string | null;
  phone_number?: string | null;
  department?: string | null;
  position?: string | null;
  last_login?: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Réponse de GET /users — tableau direct (pas de wrapper).
 */
export type UserListResponse = UserItem[];

/**
 * Réponse de PATCH /users/:id/status.
 */
export interface UserStatusUpdateResponse {
  success: boolean;
  user: UserItem;
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

/**
 * Un projet tel que retourné par GET /projects et GET /projects/:id.
 * Réexporte le type Project de project.ts pour cohérence avec les services.
 */
export type ProjectItem = Project;

/**
 * Réponse de GET /projects — tableau direct.
 */
export type ProjectListResponse = ProjectItem[];

/**
 * Réponse des actions d'état (approve, submit, hold, close, archive).
 */
export interface ProjectActionResponse {
  success: boolean;
  /** Statut résultant côté backend */
  status?: string;
  /** Timestamp UTC de l'action (soumission, fermeture…) */
  submittedAt?: string | null;
  closedAt?: string | null;
}

/**
 * Réponse de POST /projects/:id/assign et POST /projects/:id/revoke.
 */
export interface ProjectAssignResponse {
  success: boolean;
  project: ProjectItem;
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

/**
 * Une tâche telle que retournée par GET /tasks et GET /tasks/:id.
 * Réexporte le type Task de taskService.ts.
 */
export type TaskItem = Task;

/**
 * Réponse paginée de GET /tasks.
 */
export interface TaskListResponse {
  tasks: TaskItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ---------------------------------------------------------------------------
// Imports / Uploads
// ---------------------------------------------------------------------------

/**
 * Un job d'import tel que retourné par GET /imports/:id/status.
 * Réexporte ImportJob de project.ts.
 */
export type ImportJobItem = ImportJob;

/**
 * Réponse de POST /uploads/sessions (démarrage d'upload résumable).
 */
export interface UploadSessionResponse {
  id: string;
  projectId: string;
  chunkSize: number;
  receivedBytes: number;
}

/**
 * Réponse de POST /uploads/sessions/:id/chunk.
 */
export interface UploadChunkResponse {
  sessionId: string;
  receivedBytes: number;
}

/**
 * Réponse de POST /uploads/sessions/:id/complete.
 */
export interface UploadCompleteResponse {
  sessionId: string;
  success: boolean;
}

// ---------------------------------------------------------------------------
// Stats & Dashboard
// ---------------------------------------------------------------------------

/**
 * Réponse de GET /stats/dashboard.
 */
export interface DashboardStatsResponse {
  usersTotal: number;
  taCount: number;
  loginsToday: number;
  loginsLast7Days: number;
}

/**
 * Réponse de GET /stats/compliance-summary.
 */
export interface ComplianceSummaryResponse {
  security: {
    events24h: number;
    failedAttempts24h: number;
    duplicateCredentialsBlocked: number;
  };
  traceability: {
    usersTotal: number;
    qrEnrolledUsers: number;
    faceEnrolledUsers: number;
    enhancedProtectionUsers: number;
  };
  availability: {
    logins24h: number;
    p95SecOpsReactionSeconds: number;
    uptimeScore: number;
  };
  generatedAt: string;
}

// ---------------------------------------------------------------------------
// Catalogues
// ---------------------------------------------------------------------------

/**
 * Réponse de POST /catalog/* (ajout d'un élément de catalogue).
 */
export interface CatalogAddResponse {
  success: boolean;
  value: string;
  items: string[];
}

// ---------------------------------------------------------------------------
// Erreurs API standardisées
// ---------------------------------------------------------------------------

/**
 * Corps d'erreur HTTP renvoyé par le backend Express en cas d'échec.
 */
export interface ApiErrorBody {
  message: string;
  /** Stack trace présente uniquement en NODE_ENV=development */
  stack?: string;
  /** Identifiants ambigus (409 sur login ambigu) */
  matches?: string[];
}
