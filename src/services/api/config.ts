import { API_URL as API_BASE_URL } from '@/config/constants';

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

interface RequestOptions {
  method?: RequestMethod;
  headers?: Record<string, string>;
  body?: any;
  includeAuth?: boolean;
}

// Fonction pour obtenir l'URL API correcte à chaque appel
// NOTE: Le réseau doit utiliser le backend directement car le proxy Vite ne fonctionne que pour localhost
const getApiBaseUrl = () => {
  return API_BASE_URL;
};

const buildRequestUrl = (baseUrl: string, endpoint: string) => `${baseUrl}${endpoint}`;

const toHttpLocalUrl = (url: string) => {
  try {
    const parsed = new URL(url);
    const isLocalHost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol === 'https:' && isLocalHost) {
      parsed.protocol = 'http:';
      return parsed.toString();
    }
  } catch {
    // Ignore parsing errors and keep original URL
  }
  return null;
};

export const apiClient = async <T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> => {
  const {
    method = 'GET',
    headers = {},
    body,
    includeAuth = true,
  } = options;

  // Récupérer le token d'authentification si nécessaire
  const token = includeAuth ? localStorage.getItem('authToken') || sessionStorage.getItem('authToken') : null;

  // Récupérer l'utilisateur courant pour transmettre des méta-informations aux mocks
  let userId = '';
  let userRole = '';
  let allowedType = '';
  let userActive = '1';
  try {
    const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
    if (userStr) {
      const u = JSON.parse(userStr || '{}');
      userId = String(u?.id || '');
      userRole = String(u?.role || '');
      // Type autorisé persistant par utilisateur
      const mapKey = userId ? `allowed_type_${userId}` : '';
      allowedType = (mapKey && (localStorage.getItem(mapKey) || sessionStorage.getItem(mapKey))) || '';
      if (!allowedType) allowedType = 'CATI';
      userActive = (String(u?.status || 'active') === 'active') ? '1' : '0';
    }
  } catch {}

  // Configurer les en-têtes par défaut
  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...(userId && { 'X-User-Id': userId }),
    ...(userRole && { 'X-User-Role': userRole }),
    ...(allowedType && { 'X-Allowed-Project-Type': allowedType }),
    ...(userActive && { 'X-User-Active': userActive }),
    ...headers,
  };

  // Supprimer le Content-Type si le corps est un FormData
  if (body instanceof FormData) {
    delete defaultHeaders['Content-Type'];
  }

  const config: RequestInit = {
    method,
    headers: defaultHeaders,
  };

  // Ajouter le corps de la requête si nécessaire
  if (body) {
    config.body = body instanceof FormData ? body : JSON.stringify(body);
  }

  try {
    const url = buildRequestUrl(getApiBaseUrl(), endpoint);
    if (import.meta.env.DEV) {
      // Minimal request debug in dev
      // eslint-disable-next-line no-console
      console.debug('[api] →', method, url);
    }
    let response: Response;
    try {
      response = await fetch(url, config);
    } catch (fetchError) {
      // Local rescue for protocol mismatch: HTTPS frontend calling HTTP backend.
      const fallbackHttpUrl = toHttpLocalUrl(url);
      if (!fallbackHttpUrl) throw fetchError;
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.warn('[api] retry over http after fetch failure →', fallbackHttpUrl);
      }
      response = await fetch(fallbackHttpUrl, config);
    }

    // 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');

    if (!response.ok) {
      if (isJson) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status} on ${endpoint}`);
      } else {
        const text = await response.text().catch(() => '');
        const hint = text.slice(0, 200).replace(/\s+/g, ' ');
        throw new Error(`HTTP ${response.status} non-JSON on ${endpoint}: ${hint}`);
      }
    }

    // Success path
    if (isJson) {
      return await response.json();
    }

    // Non-JSON success usually indicates MSW not intercepting and Vite returned HTML
    const text = await response.text().catch(() => '');
    if (/<!doctype html|<html/i.test(text)) {
      throw new Error(`Non-JSON HTML response on ${endpoint}. Probable MSW non-interception (index.html served).`);
    }
    try {
      return JSON.parse(text) as T; // last resort if server forgot header
    } catch {
      throw new Error(`Unexpected non-JSON response on ${endpoint}: ${text.slice(0, 200).replace(/\s+/g, ' ')}`);
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('API Error:', error);
    throw error;
  }
};

export default apiClient;
