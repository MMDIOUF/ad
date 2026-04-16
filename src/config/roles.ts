import { UserRole } from "@/types/auth";
import { ALL_APP_ROLES, ADMIN_UI_ROLES } from "./dgapReference";

type RoleConfig = {
  ADMIN: UserRole[];
  SUPERVISOR: UserRole[];
  CHEF_PROJET: UserRole[];
  TELEOPERATOR: UserRole[];
  QUALITY_CONTROL: UserRole[];
  STANDARD: UserRole[];
  ALL: UserRole[];
};

const LEGACY_ADMIN: UserRole[] = ["Super Admin", "Admin"];
const LEGACY_SUP: UserRole[] = ["Superviseur", "Quality Control"];
const LEGACY_CHEF: UserRole[] = ["Chef de projet"];
const LEGACY_TEL: UserRole[] = ["Téléopérateur"];
const LEGACY_STANDARD: UserRole[] = ["Chef de projet", "Téléopérateur", "MSU", "Field", "DP/Scripting"];
const LEGACY_ALL: UserRole[] = [
  "Super Admin",
  "Admin",
  "Superviseur",
  "Chef de projet",
  "Téléopérateur",
  "Quality Control",
  "MSU",
  "Field",
  "DP/Scripting",
];

const DGAP_AS_SUPERVISION: UserRole[] = [
  "DGAP-INS",
  "DRAP-DIR",
  "DRAP-OFF",
  "ETS-DIR",
  "ETS-ADJ",
  "DGAP-SUR",
  "DGAP-CON",
];

const DGAP_AS_CHEF: UserRole[] = ["DRAP-DIR", "ETS-DIR", "DGAP-CHA"];
const DGAP_AS_FIELD: UserRole[] = [
  "ETS-GRE",
  "ETS-GFC",
  "ETS-CC",
  "ETS-COM",
  "ETS-INF",
  "DRAP-COM",
  "DRAP-SEC",
  "DGAP-AA",
  "DGAP-SEC",
];

export const ROLES: RoleConfig = {
  ADMIN: [...LEGACY_ADMIN, ...(ADMIN_UI_ROLES as UserRole[])],
  SUPERVISOR: [...LEGACY_SUP, ...DGAP_AS_SUPERVISION],
  CHEF_PROJET: [...LEGACY_CHEF, ...DGAP_AS_CHEF],
  TELEOPERATOR: [...LEGACY_TEL, ...DGAP_AS_FIELD],
  QUALITY_CONTROL: ["Quality Control", "DGAP-INS", "DGAP-CON"],
  STANDARD: [...LEGACY_STANDARD, ...DGAP_AS_FIELD],
  ALL: [...new Set([...LEGACY_ALL, ...(ALL_APP_ROLES as UserRole[])])],
};
