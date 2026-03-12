import { UserRole } from "@/types/auth";

type RoleConfig = {
  ADMIN: UserRole[];
  SUPERVISOR: UserRole[];
  CHEF_PROJET: UserRole[];
  TELEOPERATOR: UserRole[];
  QUALITY_CONTROL: UserRole[];
  STANDARD: UserRole[]; // Non-admin/supervisor
  ALL: UserRole[];
};

export const ROLES: RoleConfig = {
  ADMIN: ['Super Admin', 'Admin'],
  SUPERVISOR: ['Superviseur', 'Quality Control'],
  CHEF_PROJET: ['Chef de projet'],
  TELEOPERATOR: ['Téléopérateur'],
  QUALITY_CONTROL: ['Quality Control'],
  STANDARD: ['Chef de projet', 'Téléopérateur', 'MSU', 'Field', 'DP/Scripting'],
  ALL: ['Super Admin', 'Admin', 'Superviseur', 'Chef de projet', 'Téléopérateur', 'Quality Control', 'MSU', 'Field', 'DP/Scripting']
};
