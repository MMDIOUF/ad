import { User, CreateUserData, UpdateUserData } from './userService';
import { SUPER_ADMINS, REGISTERED_USERS } from '@/types/auth';

// Données initiales pour les utilisateurs
const mockUsers: User[] = [
  // Super Admins
  {
    id: 'AMN',
    email: 'Arnaud.Moisan@ipsos.com',
    fullName: 'Arnaud Moisan',
    role: 'Super Admin',
    status: 'active',
    lastLogin: '2025-10-03T08:15:00Z',
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    department: 'Direction',
    position: 'Directeur Général'
  },
  {
    id: 'DTE',
    email: 'Desiree.Tiemtore@ipsos.com',
    fullName: 'Désirée Tiemtore',
    role: 'Super Admin',
    status: 'active',
    lastLogin: '2025-10-02T14:30:00Z',
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    department: 'Direction',
    position: 'Directrice Adjointe'
  },
  {
    id: 'GDF',
    email: 'Georgette.Diouf@ipsos.com',
    fullName: 'Georgette Angela Diouf',
    role: 'Super Admin',
    status: 'active',
    lastLogin: '2025-10-03T09:45:00Z',
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    department: 'Direction',
    position: 'Directrice des Opérations'
  },
  {
    id: 'NCE',
    email: 'Ndeye.Cisse@ipsos.com',
    fullName: 'Ndeye Fatou Cissé',
    role: 'Super Admin',
    status: 'active',
    lastLogin: '2025-10-02T16:20:00Z',
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    department: 'Direction',
    position: 'Directrice RH'
  },
  // Master Admin (ajout pour ciblage messagerie)
  {
    id: '7702',
    email: 'mouhamed.diouf@ipsos.com',
    fullName: 'Mouhamed Diouf',
    role: 'Super Admin' as any,
    status: 'active',
    lastLogin: '2025-10-03T10:00:00Z',
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    department: 'Direction',
    position: 'Super Administrateur'
  },

  // Démo nouveaux rôles
  {
    id: 'rp',
    email: 'rp@ipsos.com',
    fullName: 'Responsable Projet Démo',
    role: 'Chef de projet' as any,
    status: 'active',
    lastLogin: '2025-10-03T08:00:00Z',
    createdAt: '2025-06-01T00:00:00Z',
    updatedAt: '2025-06-01T00:00:00Z',
    department: 'Projets',
    position: 'Responsable de Projet'
  },
  {
    id: 'qc',
    email: 'qc@ipsos.com',
    fullName: 'Qualité Contrôle Démo',
    role: 'Quality Control' as any,
    status: 'active',
    lastLogin: '2025-10-03T08:05:00Z',
    createdAt: '2025-06-01T00:00:00Z',
    updatedAt: '2025-06-01T00:00:00Z',
    department: 'Qualité',
    position: 'Quality Control'
  },
  
  // Superviseurs
  {
    id: 'SUP001',
    email: 'Josiane.Diamacoune@ipsos.com',
    fullName: 'Josiane DIAMACOUNE',
    role: 'Superviseur',
    status: 'active',
    lastLogin: '2025-10-03T09:00:00Z',
    createdAt: '2025-03-01T00:00:00Z',
    updatedAt: '2025-03-01T00:00:00Z',
    department: 'Opérations',
    position: 'Superviseur'
  },
  {
    id: 'SUP002',
    email: 'Khadim.Diop@ipsos.com',
    fullName: 'Khadim DIOP',
    role: 'Superviseur',
    status: 'active',
    lastLogin: '2025-10-03T08:30:00Z',
    createdAt: '2025-03-01T00:00:00Z',
    updatedAt: '2025-03-01T00:00:00Z',
    department: 'Opérations',
    position: 'Superviseur'
  },
  
  // Quality Control
  {
    id: 'QC003',
    email: 'Fatoumata.Diouf@ipsos.com',
    fullName: 'Fatoumata Diouf',
    role: 'Quality Control' as any,
    status: 'active',
    lastLogin: '2025-10-02T10:15:00Z',
    createdAt: '2025-02-15T00:00:00Z',
    updatedAt: '2025-02-15T00:00:00Z',
    department: 'Qualité',
    position: 'Quality Control'
  },
  {
    id: 'QC004',
    email: 'Ndeyefatou.Diop@ipsos.com',
    fullName: 'Ndeye Fatou Diop',
    role: 'Quality Control' as any,
    status: 'active',
    lastLogin: '2025-10-02T11:20:00Z',
    createdAt: '2025-02-15T00:00:00Z',
    updatedAt: '2025-02-15T00:00:00Z',
    department: 'Qualité',
    position: 'Quality Control'
  },
  {
    id: 'QC006',
    email: 'Codou.Diouf@ipsos.com',
    fullName: 'Codou Diouf',
    role: 'Quality Control' as any,
    status: 'active',
    lastLogin: '2025-10-01T14:30:00Z',
    createdAt: '2025-02-15T00:00:00Z',
    updatedAt: '2025-02-15T00:00:00Z',
    department: 'Qualité',
    position: 'Quality Control'
  },
  {
    id: 'QC005',
    email: 'Ndeyefatou.Diarra@ipsos.com',
    fullName: 'Ndeye Fatou Diarra',
    role: 'Quality Control' as any,
    status: 'active',
    lastLogin: '2025-10-01T16:45:00Z',
    createdAt: '2025-02-15T00:00:00Z',
    updatedAt: '2025-02-15T00:00:00Z',
    department: 'Qualité',
    position: 'Quality Control'
  },
  
  // Téléopérateurs
  {
    id: '0360',
    email: 'Moussa.Badji@ipsos.com',
    fullName: 'Moussa Badji',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1029',
    email: 'Marieme.Barro@ipsos.com',
    fullName: 'Marième Barro',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '2002',
    email: 'Yaya.Ba@ipsos.com',
    fullName: 'Yaya Ba',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '2025-10-02T11:30:00Z',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1050',
    email: 'Moise.Dieme@ipsos.com',
    fullName: 'Moise Dièmè',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '2025-10-02T09:45:00Z',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1040',
    email: 'Idjatou.Bah@ipsos.com',
    fullName: 'Idjatou Bah',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0367',
    email: 'Samba.Diagne@ipsos.com',
    fullName: 'Samba Diagne',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '2025-10-03T08:20:00Z',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0008',
    email: 'Mariefatmee.Bougazelli@ipsos.com',
    fullName: 'Marie Fatmèe Bougazelli',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0365',
    email: 'Ouleye.Ly@ipsos.com',
    fullName: 'Oulèye Ly',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '2025-10-01T15:10:00Z',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0361',
    email: 'Amsatou.Niang@ipsos.com',
    fullName: 'Amsatou Niang',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '2025-10-02T14:25:00Z',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0356',
    email: 'Maimouna.Diallo@ipsos.com',
    fullName: 'Maimouna Diallo',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0331',
    email: 'Therese.Diouf@ipsos.com',
    fullName: 'Thèrèse Diouf',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '2025-10-01T10:30:00Z',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1048',
    email: 'Ngone.Thiam@ipsos.com',
    fullName: 'N\'goné Thiam',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1042',
    email: 'Agnes.Thiaw@ipsos.com',
    fullName: 'Agnès Thiaw',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1023',
    email: 'Sarouba.Diedhiou@ipsos.com',
    fullName: 'Sarouba Dièdhiou',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1016',
    email: 'Abdoulaye.Diakhate@ipsos.com',
    fullName: 'Abdoulaye Diakhatè',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1047',
    email: 'Fatimata.Seck@ipsos.com',
    fullName: 'Fatimata Seck',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0332',
    email: 'Daouda.Dia@ipsos.com',
    fullName: 'Daouda Dia',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0368',
    email: 'YayeAwa.Diagne@ipsos.com',
    fullName: 'Yaye awa Diagne',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0104',
    email: 'Maimouna.Diamanka@ipsos.com',
    fullName: 'Maimouna Diamanka',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0366',
    email: 'JeanMarc.AliouneBadaraDiakite@ipsos.com',
    fullName: 'Jean -Marc alioune badara Diakite',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1046',
    email: 'AlphaOumar.Diallo@ipsos.com',
    fullName: 'Alpha oumar Diallo',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0370',
    email: 'Insa.Thena@ipsos.com',
    fullName: 'Insa Théna',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0354',
    email: 'Moussa.Mballo@ipsos.com',
    fullName: 'Moussa Mballo',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1045',
    email: 'Bacary.Badji@ipsos.com',
    fullName: 'Bacary badji',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1043',
    email: 'Hadjiratou.Balde@ipsos.com',
    fullName: 'Hadjiratou Balde',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0358',
    email: 'Adama.Ndong@ipsos.com',
    fullName: 'Adama Ndong',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1044',
    email: 'NdeyeAnta.Seye@ipsos.com',
    fullName: 'Ndeye Anta Seye',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '0001',
    email: 'MadiorPierre.Sadji@ipsos.com',
    fullName: 'Madior Pierre Sadji',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1041',
    email: 'Salimata.Diop@ipsos.com',
    fullName: 'Salimata Diop',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  },
  {
    id: '1051',
    email: 'Fatou.DiopNdiaye@ipsos.com',
    fullName: 'Fatou Diop Ndiaye',
    role: 'Téléopérateur' as any,
    status: 'active',
    lastLogin: '',
    createdAt: '2025-04-15T00:00:00Z',
    updatedAt: '2025-04-15T00:00:00Z',
    department: 'Opérations',
    position: 'Téléopérateur'
  }
  // Les autres téléopérateurs pourraient être ajoutés de la même façon
];

// Service simulé pour la gestion des utilisateurs
const USERS_STORAGE_KEY = 'mock_users_v1';
const USERS_CHANNEL_NAME = 'users_channel_v1';

function getUsersChannel(): BroadcastChannel | null {
  try {
    if (typeof window === 'undefined' || !(window as any).BroadcastChannel) return null;
    return new BroadcastChannel(USERS_CHANNEL_NAME);
  } catch { return null; }
}

function loadStore(): User[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function saveStore(users: User[]) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    try { getUsersChannel()?.postMessage({ type: 'users_update', ts: Date.now() }); } catch {}
  } catch {}
}

function getPasswordMap(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem('user_passwords') || '{}');
  } catch {
    return {};
  }
}

function savePasswordMap(map: Record<string, string>) {
  try { localStorage.setItem('user_passwords', JSON.stringify(map)); } catch {}
}

function ensureSeeded() {
  const current = loadStore();
  if (current.length === 0) {
    // seed initial mock list only once
    saveStore([...mockUsers]);
  }
}
export const mockUserService = {
  // Récupérer tous les utilisateurs
  getUsers(): Promise<User[]> {
    ensureSeeded();
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([...loadStore()]);
      }, 300);
    });
  },

  // Récupérer un utilisateur par son ID
  getUserById(userId: string): Promise<User> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        ensureSeeded();
        const list = loadStore();
        const user = list.find(u => u.id === userId);
        if (user) {
          resolve({...user});
        } else {
          reject(new Error('Utilisateur non trouvé'));
        }
      }, 200);
    });
  },

  // Créer un nouvel utilisateur
  createUser(userData: CreateUserData): Promise<User> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const now = new Date().toISOString();
        ensureSeeded();
        const list = loadStore();
        // Générer un ID unique:
        // - Si rôle Téléopérateur: ID numérique à 4 chiffres aléatoires, unique parmi tous les IDs existants
        // - Sinon: conserver le schéma USERxxxx existant
        const existingIds = new Set(list.map(u => (u.id || '').toString().toLowerCase()));

        const generateUniqueNumericId = (): string => {
          // Essayer aléatoirement
          for (let i = 0; i < 10000; i++) {
            const candidate = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
            if (!existingIds.has(candidate.toLowerCase())) return candidate;
          }
          // Fallback séquentiel
          for (let i = 0; i < 10000; i++) {
            const candidate = i.toString().padStart(4, '0');
            if (!existingIds.has(candidate.toLowerCase())) return candidate;
          }
          // Ultime fallback (ne devrait pas arriver)
          return `9${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
        };

        const generateDefaultUserId = (): string => {
          for (let i = 0; i < 10000; i++) {
            const candidate = `USER${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
            if (!existingIds.has(candidate.toLowerCase())) return candidate;
          }
          return `USER${Date.now().toString().slice(-4)}`;
        };

        const isTeleop = ((userData.role as any) === 'Téléopérateur' || (userData.role as any) === 'TA');
        const newId = isTeleop ? generateUniqueNumericId() : generateDefaultUserId();

        const newUser: User = {
          id: newId,
          email: userData.email,
          fullName: userData.fullName,
          role: userData.role,
          status: 'active',
          createdAt: now,
          updatedAt: now,
          phoneNumber: userData.phoneNumber,
          department: userData.department,
          position: userData.position
        };

        const next = [newUser, ...list];
        saveStore(next);
        // Enregistrer le mot de passe fourni par l'admin pour la connexion du nouvel utilisateur
        try {
          const pwd = (userData as any).password;
          if (pwd && typeof pwd === 'string' && pwd.length > 0) {
            const map = getPasswordMap();
            map[newId] = pwd;
            savePasswordMap(map);
          }
        } catch {}
        resolve({ ...newUser });
      }, 500);
    });
  },
  // Mettre à jour un utilisateur
  updateUser(userId: string, userData: UpdateUserData): Promise<User> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        ensureSeeded();
        const list = loadStore();
        const index = list.findIndex(u => u.id === userId);
        if (index !== -1) {
          list[index] = {
            ...list[index],
            ...userData,
            updatedAt: new Date().toISOString()
          };
          saveStore(list);
          resolve({ ...list[index] });
        } else {
          reject(new Error('Utilisateur non trouvé'));
        }
      }, 300);
    });
  },

  // Supprimer un utilisateur
  deleteUser(userId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        ensureSeeded();
        const list = loadStore();
        const index = list.findIndex(u => u.id === userId);
        if (index !== -1) {
          list.splice(index, 1);
          saveStore(list);
          // Nettoyer le mot de passe persistant associé
          try {
            const map = getPasswordMap();
            if (map[userId] !== undefined) {
              delete map[userId];
              savePasswordMap(map);
            }
          } catch {}
          resolve();
        } else {
          reject(new Error('Utilisateur non trouvé'));
        }
      }, 300);
    });
  },

  // Changer le statut d'un utilisateur
  updateUserStatus(userId: string, status: 'active' | 'inactive'): Promise<User> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        ensureSeeded();
        const list = loadStore();
        const index = list.findIndex(u => u.id === userId);
        if (index !== -1) {
          list[index].status = status;
          list[index].updatedAt = new Date().toISOString();
          saveStore(list);
          resolve({ ...list[index] });
        } else {
          reject(new Error('Utilisateur non trouvé'));
        }
      }, 200);
    });
  },

  // Changer le rôle d'un utilisateur (fonction spécifique pour l'assignation de rôles)
  changeUserRole(userId: string, newRole: string): Promise<User> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        ensureSeeded();
        const list = loadStore();
        const index = list.findIndex(u => u.id === userId);
        if (index !== -1) {
          // Vérifier que ce n'est pas un Super Admin (qui ne peut pas être modifié)
          if (list[index].role === 'Super Admin') {
            reject(new Error('Impossible de modifier le rôle d\'un Super Admin'));
            return;
          }
          
          // Mettre à jour le rôle
          list[index].role = newRole as any;
          list[index].updatedAt = new Date().toISOString();
          saveStore(list);
          resolve({ ...list[index] });
        } else {
          reject(new Error('Utilisateur non trouvé'));
        }
      }, 300);
    });
  },

  // Rechercher des utilisateurs
  searchUsers(query: string): Promise<User[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        ensureSeeded();
        const list = loadStore();
        if (!query) {
          resolve([...list]);
          return;
        }
        
        const lowerQuery = query.toLowerCase();
        const results = list.filter(user => 
          user.fullName.toLowerCase().includes(lowerQuery) ||
          user.email.toLowerCase().includes(lowerQuery) ||
          user.id.toLowerCase().includes(lowerQuery) ||
          user.role.toLowerCase().includes(lowerQuery)
        );
        
        resolve(results);
      }, 300);
    });
  },

  // Récupérer les utilisateurs par rôle
  getUsersByRole(role: string): Promise<User[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        ensureSeeded();
        const users = loadStore().filter(u => u.role === role);
        resolve([...users]);
      }, 200);
    });
  }
};

export default mockUserService;
