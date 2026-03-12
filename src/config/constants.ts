// URL de base de l'API
// Pour réseau local: utiliser backend directement (pas de proxy Vite sur réseau)
// En production: utiliser VITE_API_URL si défini, sinon backend local
export const getApiUrl = () => {
  return import.meta.env.VITE_API_URL || '/api';
};

export const API_URL = getApiUrl();

// Durée d'expiration du cache (en millisecondes)
export const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Durée d'expiration du token JWT (en secondes)
export const JWT_EXPIRATION = 3600; // 1 heure

// Rôles utilisateur
export const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  SUPERVISOR: 'Superviseur',
  TA: 'TA',
  PROJECT_MANAGER: 'Chef de projet',
  MSU: 'MSU',
  FIELD: 'Field',
  DP_SCRIPTING: 'DP/Scripting',
} as const;

// Types de notification
export const NOTIFICATION_TYPES = {
  SUCCESS: 'success',
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info',
} as const;

// Tailles de pagination
export const PAGE_SIZES = [10, 25, 50, 100] as const;

export const DEFAULT_PAGE_SIZE = 10;

// Formats de date
export const DATE_FORMATS = {
  DATE: 'dd/MM/yyyy',
  DATETIME: 'dd/MM/yyyy HH:mm',
  TIME: 'HH:mm',
  ISO: "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
} as const;

// Thèmes de l'application
export const THEMES = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
} as const;

// Langues supportées
export const LANGUAGES = {
  FR: 'fr',
  EN: 'en',
} as const;

export const DEFAULT_LANGUAGE = LANGUAGES.FR;

// Configuration des métadonnées par défaut
export const DEFAULT_METADATA = {
  title: 'Admin TA',
  description: 'Application d\'administration pour les TAs',
  keywords: ['admin', 'ta', 'gestion', 'tableau de bord'],
  author: 'Équipe TA',
} as const;
