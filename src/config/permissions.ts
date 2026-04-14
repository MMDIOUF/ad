import type { UserRole } from "@/types/auth";

// Central matrix of permissions. Single source of truth.
// You can extend features as needed. Keep keys stable.
export type FeatureKey =
  | "nav.home"
  | "nav.messages"
  | "nav.notifications"
  | "nav.calendar"
  | "nav.tasks"
  | "nav.documents"
  | "nav.reports"
  | "nav.projects"
  | "nav.alerts"
  | "nav.eod"
  | "nav.inactivity"
  | "nav.targets"
  | "nav.cati_dimension"
  | "nav.cati_kobo"
  | "nav.cati_ifield"
  | "admin.users"
  | "admin.roles"
  | "admin.permissions"
  | "admin.settings"
  | "supervisor.requests"
  | "supervisor.ta";

const SA: UserRole = "Super Admin";
const AD: UserRole = "Admin";
const SUP: UserRole = "Superviseur";
const QC: UserRole = "Quality Control";
const RP: UserRole = "Chef de projet";
const TA: UserRole = "Téléopérateur";
const MSU: UserRole = "MSU";
const FIELD: UserRole = "Field";
const DP: UserRole = "DP/Scripting";

const ALL: UserRole[] = [SA, AD, SUP, QC, RP, TA, MSU, FIELD, DP];
const ADMINS: UserRole[] = [SA, AD];
const SPV_RP_QC: UserRole[] = [SUP, RP, QC];
const TA_ONLY: UserRole[] = [TA];
const STANDARD_PLUS: UserRole[] = [RP, TA, MSU, FIELD, DP];

const PERMISSIONS: Record<FeatureKey, UserRole[]> = {
  "nav.home": [SA, AD, SUP, QC, RP, TA, MSU, FIELD, DP],
  "nav.messages": [],
  "nav.notifications": [],
  "nav.calendar": ALL,
  "nav.tasks": ALL,
  "nav.documents": [],
  "nav.reports": [],
  "nav.projects": ALL,
  "nav.alerts": [],
  "nav.eod": [],
  "nav.inactivity": [],
  "nav.targets": [],
  "nav.cati_dimension": [],
  "nav.cati_kobo": [],
  "nav.cati_ifield": [],
  "admin.users": ADMINS,
  "admin.roles": ADMINS,
  "admin.permissions": ADMINS,
  "admin.settings": ADMINS,
  "supervisor.requests": [SUP, QC, RP],
  "supervisor.ta": [SUP, QC, RP],
};

export function rolesForFeature(key: FeatureKey): UserRole[] {
  return PERMISSIONS[key] || [];
}

export function can(role: UserRole | undefined, key: FeatureKey): boolean {
  if (!role) return false;
  // Master admin (Super Admin) has unrestricted access
  if (role === 'Super Admin') return true;
  const allowed = PERMISSIONS[key] || [];
  return allowed.includes(role);
}
