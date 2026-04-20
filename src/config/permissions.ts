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

// Legacy roles (compat)
const SA: UserRole = "Super Admin";
const AD: UserRole = "Admin";
const SUP: UserRole = "Superviseur";
const QC: UserRole = "Quality Control";
const RP: UserRole = "Chef de projet";
const TA: UserRole = "Téléopérateur";
const MSU: UserRole = "MSU";
const FIELD: UserRole = "Field";
const DP: UserRole = "DP/Scripting";

// DGAP roles (référentiel interne)
const DGAP_DIR: UserRole = "DGAP-DIR";
const DGAP_DC: UserRole[] = ["DGAP-DC-AJ", "DGAP-DC-RH", "DGAP-DC-SEC", "DGAP-DC-RS", "DGAP-DC-FIN"];
const DGAP_INS: UserRole = "DGAP-INS";

const DRAP_DIR: UserRole = "DRAP-DIR";
const DRAP_OFF: UserRole = "DRAP-OFF";

const ETS_DIR: UserRole = "ETS-DIR";
const ETS_ADJ: UserRole = "ETS-ADJ";
const ETS_GFC: UserRole = "ETS-GFC";
const ETS_GRE: UserRole = "ETS-GRE";
const ETS_CC: UserRole = "ETS-CC";

const ALL: UserRole[] = [
  // legacy
  SA, AD, SUP, QC, RP, TA, MSU, FIELD, DP,
  // dgap
  DGAP_DIR,
  ...DGAP_DC,
  DGAP_INS,
  DRAP_DIR,
  DRAP_OFF,
  ETS_DIR,
  ETS_ADJ,
  ETS_GFC,
  ETS_GRE,
  ETS_CC,
];

const ADMINS: UserRole[] = [SA, AD, DGAP_DIR, ...DGAP_DC];
const SUPERVISION: UserRole[] = [SUP, QC, RP, DGAP_INS, DRAP_DIR, DRAP_OFF, ETS_DIR, ETS_ADJ];

const PERMISSIONS: Record<FeatureKey, UserRole[]> = {
  "nav.home": ALL,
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
  "supervisor.requests": SUPERVISION,
  "supervisor.ta": SUPERVISION,
};

export function rolesForFeature(key: FeatureKey): UserRole[] {
  return PERMISSIONS[key] || [];
}

export function can(role: UserRole | undefined, key: FeatureKey): boolean {
  if (!role) return false;
  // Master admin has unrestricted access
  if (role === "Super Admin" || role === "DGAP-DIR") return true;
  const allowed = PERMISSIONS[key] || [];
  return allowed.includes(role);
}
