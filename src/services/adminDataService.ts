// Local admin data persistence for roles, permissions, and settings
export type Role = {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  usersCount: number;
  isSystem: boolean;
};

export type PermissionRoles = { admin: boolean; supervisor: boolean; ta: boolean };
export type PermissionItem = { id: string; name: string; description: string; roles: PermissionRoles };
export type PermissionGroup = { id: string; name: string; description: string; icon?: string; permissions: PermissionItem[] };

export type Settings = {
  general: { appName: string; timezone: string; language: string; dateFormat: string; timeFormat: string };
  security: { require2FA: boolean; passwordExpiry: number; failedLoginAttempts: number; sessionTimeout: number };
  email: { smtpHost: string; smtpPort: string; smtpUser: string; smtpPassword: string; fromEmail: string; fromName: string };
  maintenance: { mode: boolean; message: string };
  backup: { autoBackup: boolean; backupFrequency: 'daily'|'weekly'|'monthly'; backupTime: string; keepBackups: number };
};

const KEYS = {
  roles: 'admin_roles',
  permissions: 'admin_permissions',
  settings: 'admin_settings',
};

const defaultRoles: Role[] = [
  { id: '1', name: 'Administrateur', description: 'Accès complet à toutes les fonctionnalités du système', permissions: ['users:manage','roles:manage','settings:manage','reports:view'], usersCount: 2, isSystem: true },
  { id: '2', name: 'Superviseur', description: 'Gestion des utilisateurs et des tâches', permissions: ['users:view','tasks:manage','reports:view'], usersCount: 5, isSystem: true },
  { id: '3', name: 'TA', description: 'Accès limité aux fonctionnalités de base', permissions: ['tasks:view','tasks:edit'], usersCount: 12, isSystem: true },
  { id: '4', name: 'Consultant', description: 'Accès en lecture seule aux tâches assignées', permissions: ['tasks:view'], usersCount: 8, isSystem: false },
];

const defaultPermissionGroups: PermissionGroup[] = [
  { id: 'users', name: 'Utilisateurs', description: 'Gestion des utilisateurs et des rôles', permissions: [
      { id: 'users:view', name: 'Voir les utilisateurs', description: 'Peut voir la liste des utilisateurs', roles: { admin: true, supervisor: true, ta: false } },
      { id: 'users:create', name: 'Créer des utilisateurs', description: 'Peut créer de nouveaux utilisateurs', roles: { admin: true, supervisor: true, ta: false } },
      { id: 'users:edit', name: 'Modifier les utilisateurs', description: 'Peut modifier les informations des utilisateurs', roles: { admin: true, supervisor: true, ta: false } },
      { id: 'users:delete', name: 'Supprimer des utilisateurs', description: 'Peut supprimer des utilisateurs', roles: { admin: true, supervisor: false, ta: false } },
      { id: 'roles:manage', name: 'Gérer les rôles', description: 'Peut créer, modifier et supprimer des rôles', roles: { admin: true, supervisor: false, ta: false } },
  ]},
  { id: 'tasks', name: 'Tâches', description: 'Gestion des tâches et des projets', permissions: [
      { id: 'tasks:view', name: 'Voir les tâches', description: 'Peut voir les tâches assignées', roles: { admin: true, supervisor: true, ta: true } },
      { id: 'tasks:create', name: 'Créer des tâches', description: 'Peut créer de nouvelles tâches', roles: { admin: true, supervisor: true, ta: false } },
      { id: 'tasks:edit', name: 'Modifier les tâches', description: 'Peut modifier les tâches existantes', roles: { admin: true, supervisor: true, ta: true } },
      { id: 'tasks:delete', name: 'Supprimer des tâches', description: 'Peut supprimer des tâches', roles: { admin: true, supervisor: true, ta: false } },
      { id: 'tasks:assign', name: 'Assigner des tâches', description: 'Peut assigner des tâches à d\'autres utilisateurs', roles: { admin: true, supervisor: true, ta: false } },
  ]},
  { id: 'reports', name: 'Rapports', description: 'Accès aux rapports et statistiques', permissions: [
      { id: 'reports:view', name: 'Voir les rapports', description: 'Peut accéder aux rapports', roles: { admin: true, supervisor: true, ta: false } },
      { id: 'reports:export', name: 'Exporter des rapports', description: 'Peut exporter des rapports au format PDF/Excel', roles: { admin: true, supervisor: true, ta: false } },
  ]},
  { id: 'settings', name: 'Paramètres', description: 'Configuration du système', permissions: [
      { id: 'settings:view', name: 'Voir les paramètres', description: 'Peut accéder aux paramètres', roles: { admin: true, supervisor: false, ta: false } },
      { id: 'settings:edit', name: 'Modifier les paramètres', description: 'Peut modifier les paramètres du système', roles: { admin: true, supervisor: false, ta: false } },
  ]},
];

const defaultSettings: Settings = {
  general: { appName: 'Admin TA', timezone: 'Europe/Paris', language: 'fr', dateFormat: 'DD/MM/YYYY', timeFormat: 'HH:mm' },
  security: { require2FA: true, passwordExpiry: 90, failedLoginAttempts: 5, sessionTimeout: 30 },
  email: { smtpHost: 'smtp.example.com', smtpPort: '587', smtpUser: 'user@example.com', smtpPassword: '********', fromEmail: 'noreply@admin-ta.com', fromName: 'Admin TA' },
  maintenance: { mode: false, message: 'Le site est actuellement en maintenance. Nous serons de retour bientôt.' },
  backup: { autoBackup: true, backupFrequency: 'daily', backupTime: '02:00', keepBackups: 30 },
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, value: T) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export const adminDataService = {
  // Roles
  getRoles(): Role[] { return load<Role[]>(KEYS.roles, defaultRoles); },
  saveRoles(roles: Role[]) { save(KEYS.roles, roles); },
  addRole(role: Omit<Role,'id'|'isSystem'|'usersCount'> & Partial<Pick<Role,'isSystem'|'usersCount'>> ) {
    const roles = this.getRoles();
    const newRole: Role = { id: String(Date.now()), usersCount: role.usersCount ?? 0, isSystem: !!role.isSystem, ...role } as Role;
    roles.push(newRole); this.saveRoles(roles); return newRole;
  },
  updateRole(role: Role) { const roles = this.getRoles().map(r => r.id === role.id ? role : r); this.saveRoles(roles); },
  deleteRole(id: string) { const roles = this.getRoles().filter(r => r.id !== id); this.saveRoles(roles); },

  // Permissions
  getPermissionGroups(): PermissionGroup[] { return load<PermissionGroup[]>(KEYS.permissions, defaultPermissionGroups); },
  savePermissionGroups(groups: PermissionGroup[]) { save(KEYS.permissions, groups); },
  togglePermission(permissionId: string, roleKey: keyof PermissionRoles) {
    const groups = this.getPermissionGroups();
    for (const g of groups) {
      for (const p of g.permissions) {
        if (p.id === permissionId) { p.roles[roleKey] = !p.roles[roleKey]; }
      }
    }
    this.savePermissionGroups(groups);
    return groups;
  },

  // Settings
  getSettings(): Settings { return load<Settings>(KEYS.settings, defaultSettings); },
  saveSettings(settings: Settings) { save(KEYS.settings, settings); },
};

export default adminDataService;
