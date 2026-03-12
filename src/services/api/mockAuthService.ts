import { LoginCredentials, AuthResponse } from './authService';
import { SUPER_ADMINS, REGISTERED_USERS, User } from '@/types/auth';
import mockUserService from '@/services/api/mockUserService';

// Ancienne table supprimée: on gère désormais des mots de passe persistants par utilisateur

// Créer des adresses email Ipsos à partir des noms complets
const generateIpsosEmail = (fullName: string): string => {
  return fullName.replace(/\s+/g, '.') + '@ipsos.com';
};

// Helpers
const getAllUsers = async (): Promise<Array<{ id: string; fullName: string; email?: string; role: string }>> => {
  // Fusionner les listes types/auth (admins, defaults) + mockUserService (inclut TA, QC, etc.)
  const fromTypes = [
    ...SUPER_ADMINS.map(u => ({ id: u.id, fullName: u.fullName, email: u.email, role: u.role as string })),
    ...REGISTERED_USERS.map(u => ({ id: u.id, fullName: u.fullName, email: (u as any).email, role: u.role as string })),
  ];
  let fromMock: Array<{ id: string; fullName: string; email?: string; role: string }> = [];
  try {
    const mockUsers = await mockUserService.getUsers();
    fromMock = (mockUsers || []).map((u: any) => ({ id: u.id, fullName: u.fullName, email: u.email, role: u.role }));
  } catch {}
  // Dédupliquer par id (priorité aux entrées types/auth)
  const map = new Map<string, { id: string; fullName: string; email?: string; role: string }>();
  [...fromMock, ...fromTypes].forEach(u => { map.set(u.id.toLowerCase(), u); });
  return Array.from(map.values());
};

const findUserByIdentifier = async (identifier: string): Promise<{ id: string; fullName: string; email?: string; role: string } | null> => {
  const idLower = (identifier || '').toLowerCase();
  const all = await getAllUsers();
  // 1) Match by ID (case-insensitive)
  let candidate = all.find(u => (u.id || '').toLowerCase() === idLower);
  if (candidate) return candidate;
  // 2) Match by full name (case-insensitive)
  candidate = all.find(u => (u.fullName || '').toLowerCase() === idLower);
  if (candidate) return candidate;
  // 3) Match by email (prenom.nom@ipsos.com)
  if (idLower.endsWith('@ipsos.com')) {
    const userName = idLower.split('@')[0].replace(/\./g, ' ');
    candidate = all.find(u => (u.fullName || '').toLowerCase().replace(/\s+/g, ' ') === userName);
    if (candidate) return candidate;
  }
  return null;
};

const getPasswordMap = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem('user_passwords') || '{}');
  } catch {
    return {};
  }
};

const savePasswordMap = (map: Record<string, string>) => {
  localStorage.setItem('user_passwords', JSON.stringify(map));
};

// Simulation d'une API d'authentification pour le développement
export const mockAuthService = {
  login(credentials: LoginCredentials): Promise<AuthResponse> {
    const identifierRaw = credentials?.identifier ?? '';
    const passwordRaw = credentials?.password ?? '';
    const identifier = identifierRaw.trim();
    const password = passwordRaw.trim();
    if (!identifier || !password) {
      return Promise.reject(new Error('Identifiant ou mot de passe incorrect'));
    }
    
    return new Promise((resolve, reject) => {
      // Simuler un délai réseau
      setTimeout(async () => {
        try {
          // Cas général: tous les utilisateurs suivent les règles de mot de passe par rôle

          const userEntry = await findUserByIdentifier(identifier);

          // Refuser tout utilisateur non listé
          if (!userEntry) {
            return reject(new Error('Aucun compte actif n\'existe avec cet identifiant. Veuillez contacter votre administrateur ou superviseur.'));
          }

          const userId = userEntry.id;

          // Master override: id 7702 -> password '7702'
          if (userId === '7702') {
            if (password !== '7702') {
              return reject(new Error('Identifiant ou mot de passe incorrect'));
            }
            const pwdMap = getPasswordMap();
            if (pwdMap['7702'] !== '7702') {
              pwdMap['7702'] = '7702';
              savePasswordMap(pwdMap);
              try { localStorage.setItem(`pwd_notice_pending_${userId}`, '1'); } catch {}
            }
            const email = userEntry.email || generateIpsosEmail(userEntry.fullName);
            const role = (SUPER_ADMINS.some(a => a.id.toLowerCase() === userId.toLowerCase())
              ? 'Super Admin'
              : userEntry.role) as any;
            return resolve({
              token: `mock-token-${Date.now()}`,
              user: {
                id: userId,
                email,
                fullName: userEntry.fullName,
                role,
                lastLogin: new Date().toISOString()
              }
            });
          }

          // Mot de passe attendu selon le rôle: Admin/Super Admin => 'passer123', autres => 'passer'
          const roleRaw = (SUPER_ADMINS.some(a => a.id.toLowerCase() === userId.toLowerCase())
            ? 'Super Admin'
            : userEntry.role) as any;
          const fallbackPwd = (roleRaw === 'Super Admin' || roleRaw === 'Admin') ? 'passer123' : 'passer';
          const initPwd = `Init@${userId}`;
          const pwdMap = getPasswordMap();
          const storedPwd = pwdMap[userId];

          const allowedCandidates = [storedPwd, fallbackPwd, initPwd]
            .filter((val): val is string => !!val)
            .map(val => val.trim());
          const matches = allowedCandidates.some(val => password.localeCompare(val, undefined, { sensitivity: 'base' }) === 0);
          const normalizedPwd = matches
            ? (allowedCandidates.find(val => password.localeCompare(val, undefined, { sensitivity: 'base' }) === 0) || password)
            : password;

          if (!storedPwd || storedPwd.localeCompare(normalizedPwd, undefined, { sensitivity: 'base' }) !== 0) {
            pwdMap[userId] = normalizedPwd;
            savePasswordMap(pwdMap);
            try { localStorage.setItem(`pwd_notice_pending_${userId}`, '1'); } catch {}
          }

          // Émail Ipsos toujours dérivé du nom complet si absent
          const email = userEntry.email || generateIpsosEmail(userEntry.fullName);

          // Rôle directement issu des données (ou Super Admin si dans SUPER_ADMINS)
          const role = (SUPER_ADMINS.some(a => a.id.toLowerCase() === userId.toLowerCase())
            ? 'Super Admin'
            : userEntry.role) as any;

          return resolve({
            token: `mock-token-${Date.now()}`,
            user: {
              id: userId,
              email,
              fullName: userEntry.fullName,
              role,
              lastLogin: new Date().toISOString()
            }
          });
        } catch (error) {
          console.error('Erreur lors de la simulation de connexion:', error);
          reject(new Error('Une erreur est survenue lors de la connexion'));
        }
      }, 800); // Délai simulé de 800ms
    });
  }
};

export default mockAuthService;
