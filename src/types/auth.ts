// NOTE: Roles are now DGAP-contextual and stored in DB as strings.
// Keep legacy roles for backward compatibility, but accept any string role from DB.
export type UserRole =
  | 'Super Admin'
  | 'Admin'
  | 'Superviseur'
  | 'Téléopérateur'
  | 'Quality Control'
  | 'Chef de projet'
  | 'MSU'
  | 'Field'
  | 'DP/Scripting'
  // DGAP / DRAP / Établissements (référentiel interne)
  | 'DGAP-DIR'
  | 'DGAP-DC-AJ'
  | 'DGAP-DC-RH'
  | 'DGAP-DC-SEC'
  | 'DGAP-DC-RS'
  | 'DGAP-DC-FIN'
  | 'DGAP-INS'
  | 'DGAP-CON'
  | 'DGAP-AA'
  | 'DGAP-SUR'
  | 'DGAP-SEC'
  | 'DGAP-CHA'
  | 'DRAP-DIR'
  | 'DRAP-OFF'
  | 'DRAP-COM'
  | 'DRAP-SEC'
  | 'ETS-DIR'
  | 'ETS-ADJ'
  | 'ETS-GFC'
  | 'ETS-GRE'
  | 'ETS-CC'
  | 'ETS-COM'
  | 'ETS-INF'
  | (string & {});

export interface User {
  id: string;
  fullName: string;
  email?: string;
  role: UserRole;
  lastLogin?: string;
  // Add other user properties as needed
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => boolean;
}

// Master admin credentials
const MASTER_ADMIN_ID = '7702';
const MASTER_ADMIN_PASSWORD = '7702';

// Super admins list
export const SUPER_ADMINS = [
  { 
    fullName: 'Arnaud Moisan', 
    id: 'AMN', 
    email: 'arnaud.moisan@example.com',
    role: 'Super Admin' as const 
  },
  { 
    fullName: 'Désirée Tiemtore', 
    id: 'DTE', 
    email: 'desiree.tiemtore@example.com',
    role: 'Super Admin' as const 
  },
  { 
    fullName: 'Georgette Angela Diouf', 
    id: 'GDF', 
    email: 'georgette.diouf@example.com',
    role: 'Super Admin' as const 
  },
  { 
    fullName: 'Ndeye Fatou Cissé', 
    id: 'NCE', 
    email: 'ndeye.cisse@example.com',
    role: 'Super Admin' as const 
  },
];

// Registered users list
export const REGISTERED_USERS: User[] = [
  // Chefs de projet
  { fullName: 'Diouma Ndiaye', id: 'DNE', role: 'Chef de projet' },
  { fullName: 'Fatou Dème', id: 'FDE', role: 'Chef de projet' },
  { fullName: 'Oumar Kande', id: 'OKE', role: 'Chef de projet' },
  { fullName: 'Abdoulaye Badji', id: 'ABI', role: 'Chef de projet' },
  { fullName: 'Lamine Diakhaté', id: 'LDE', role: 'Chef de projet' },
  { fullName: 'Guiby Diarra', id: 'GDA', role: 'Chef de projet' },
  { fullName: 'Henry Devis Diouf', id: 'HDF', role: 'Chef de projet' },
  { fullName: 'Alpha Diallo', id: 'ado', role: 'Chef de projet' },
  { fullName: 'Fatou Kiné Sika', id: 'FSA', role: 'Chef de projet' },
  { fullName: 'Abibatou Ba', id: 'aba', role: 'Chef de projet' },
  { fullName: 'Seynabou Ndiaye', id: 'SNE', role: 'Chef de projet' },
  { fullName: 'Drissa Dougoumale', id: 'DDE', role: 'Chef de projet' },

  // Superviseurs
  { fullName: 'Josiane DIAMACOUNE', id: 'SUP001', role: 'Superviseur' },
  { fullName: 'Khadim DIOP', id: 'SUP002', role: 'Superviseur' },

  // Quality Control
  { fullName: 'Fatoumata Diouf', id: 'QC003', role: 'Quality Control' },
  { fullName: 'Ndeye fatou Diop', id: 'QC004', role: 'Quality Control' },
  { fullName: 'Codou Diouf', id: 'QC006', role: 'Quality Control' },
  { fullName: 'Ndeye Fatou Diarra', id: 'QC005', role: 'Quality Control' },

  // Téléopérateurs
  { id: '0360', fullName: 'Moussa Badji', role: 'Téléopérateur' },
  { id: '1029', fullName: 'Marième Barro', role: 'Téléopérateur' },
  { id: '2002', fullName: 'Yaya Ba', role: 'Téléopérateur' },
  { id: '1050', fullName: 'Moise Dièmè', role: 'Téléopérateur' },
  { id: '1040', fullName: 'Idjatou Bah', role: 'Téléopérateur' },
  { id: '0367', fullName: 'Samba Diagne', role: 'Téléopérateur' },
  { id: '0008', fullName: 'Marie Fatmèe Bougazelli', role: 'Téléopérateur' },
  { id: '0365', fullName: 'Oulèye Ly', role: 'Téléopérateur' },
  { id: '0361', fullName: 'Amsatou Niang', role: 'Téléopérateur' },
  { id: '0356', fullName: 'Maimouna Diallo', role: 'Téléopérateur' },
  { id: '0331', fullName: 'Thèrèse Diouf', role: 'Téléopérateur' },
  { id: '1048', fullName: 'N’goné Thiam', role: 'Téléopérateur' },
  { id: '1042', fullName: 'Agnès Thiaw', role: 'Téléopérateur' },
  { id: '1023', fullName: 'Sarouba Dièdhiou', role: 'Téléopérateur' },
  { id: '1016', fullName: 'Abdoulaye Diakhatè', role: 'Téléopérateur' },
  { id: '1047', fullName: 'Fatimata Seck', role: 'Téléopérateur' },
  { id: '0332', fullName: 'Daouda Dia', role: 'Téléopérateur' },
  { id: '0368', fullName: 'Yaye awa Diagne', role: 'Téléopérateur' },
  { id: '0104', fullName: 'Maimouna Diamanka', role: 'Téléopérateur' },
  { id: '0366', fullName: 'Jean -Marc alioune badara Diakite', role: 'Téléopérateur' },
  { id: '1046', fullName: 'Alpha oumar Diallo', role: 'Téléopérateur' },
  { id: '0370', fullName: 'Insa Théna', role: 'Téléopérateur' },
  { id: '0354', fullName: 'Moussa Mballo', role: 'Téléopérateur' },
  { id: '1045', fullName: 'Bacary badji', role: 'Téléopérateur' },
  { id: '1043', fullName: 'Hadjiratou Balde', role: 'Téléopérateur' },
  { id: '0358', fullName: 'Adama Ndong', role: 'Téléopérateur' },
  { id: '1044', fullName: 'Ndeye Anta Seye', role: 'Téléopérateur' },
  { id: '0001', fullName: 'Madior Pierre Sadji', role: 'Téléopérateur' },
  { id: '1041', fullName: 'Salimata Diop', role: 'Téléopérateur' },
  { id: '1051', fullName: 'Fatou Diop Ndiaye', role: 'Téléopérateur' },
];
