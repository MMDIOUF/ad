import { v4 as uuidv4 } from 'uuid';

// Types
export interface UserCreationRequest {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  department?: string;
  position?: string;
  requestedBy: string; // ID du superviseur qui fait la demande
  requestedAt: string; // Date au format ISO
  status: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  temporaryPassword?: string; // Mot de passe temporaire généré après approbation
}

// Demandes simulées pour la démo
const mockUserCreationRequests: UserCreationRequest[] = [
  {
    id: 'req-001',
    firstName: 'Amadou',
    lastName: 'Diallo',
    email: 'Amadou.Diallo@ipsos.com',
    role: 'Téléopérateur',
    department: 'Opérations',
    position: 'Téléopérateur',
    requestedBy: 'SUP001', // Josiane DIAMACOUNE
    requestedAt: '2025-10-01T09:30:00Z',
    status: 'pending'
  },
  {
    id: 'req-002',
    firstName: 'Mariama',
    lastName: 'Sow',
    email: 'Mariama.Sow@ipsos.com',
    role: 'Téléopérateur',
    department: 'Opérations',
    position: 'Téléopérateur',
    requestedBy: 'SUP002', // Khadim DIOP
    requestedAt: '2025-10-02T10:15:00Z',
    status: 'pending'
  },
  {
    id: 'req-003',
    firstName: 'Omar',
    lastName: 'Diop',
    email: 'Omar.Diop@ipsos.com',
    role: 'Quality Control',
    department: 'Qualité',
    position: 'Quality Control',
    requestedBy: 'SUP001', // Josiane DIAMACOUNE
    requestedAt: '2025-09-28T14:20:00Z',
    status: 'approved',
    approvedBy: 'AMN', // Arnaud Moisan
    approvedAt: '2025-09-29T09:10:00Z',
    temporaryPassword: 'User2025!'
  },
  {
    id: 'req-004',
    firstName: 'Fatou',
    lastName: 'Ndiaye',
    email: 'Fatou.Ndiaye@ipsos.com',
    role: 'Téléopérateur',
    department: 'Opérations',
    position: 'Téléopérateur',
    requestedBy: 'SUP002', // Khadim DIOP
    requestedAt: '2025-09-27T11:30:00Z',
    status: 'rejected',
    rejectedBy: 'DTE', // Désirée Tiemtore
    rejectedAt: '2025-09-28T13:45:00Z',
    rejectionReason: 'Informations incomplètes, veuillez préciser le département et fournir les qualifications.'
  }
];

// Clé de stockage local pour les demandes
const USER_REQUESTS_STORAGE_KEY = 'ipsos_user_creation_requests';

// Fonction utilitaire pour générer un mot de passe temporaire
const generateTemporaryPassword = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const specialChars = '!@#$%^&*()';
  let result = '';
  
  // 6 caractères alphanumériques
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  // 2 caractères spéciaux
  for (let i = 0; i < 2; i++) {
    result += specialChars.charAt(Math.floor(Math.random() * specialChars.length));
  }
  
  return result;
};

// Service pour gérer les demandes de création d'utilisateurs
export const mockUserRequestService = {
  // Récupérer toutes les demandes
  getRequests(): Promise<UserCreationRequest[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Charger depuis le localStorage si disponible
        const savedRequests = localStorage.getItem(USER_REQUESTS_STORAGE_KEY);
        const requests = savedRequests ? JSON.parse(savedRequests) : [];
        resolve(requests);
      }, 500);
    });
  },
  
  // Récupérer les demandes en attente
  getPendingRequests(): Promise<UserCreationRequest[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const savedRequests = localStorage.getItem(USER_REQUESTS_STORAGE_KEY);
        const requests = savedRequests ? JSON.parse(savedRequests) : [];
        resolve(requests.filter((req: UserCreationRequest) => req.status === 'pending'));
      }, 500);
    });
  },
  
  // Récupérer les demandes par superviseur
  getRequestsBySupervisor(supervisorId: string): Promise<UserCreationRequest[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const savedRequests = localStorage.getItem(USER_REQUESTS_STORAGE_KEY);
        const requests = savedRequests ? JSON.parse(savedRequests) : [];
        resolve(requests.filter((req: UserCreationRequest) => req.requestedBy === supervisorId));
      }, 500);
    });
  },
  
  // Créer une nouvelle demande
  createRequest(requestData: Omit<UserCreationRequest, 'id' | 'status' | 'requestedAt'>): Promise<UserCreationRequest> {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Créer un nouvel ID unique
        const newRequest: UserCreationRequest = {
          ...requestData,
          id: `req-${uuidv4().slice(0, 8)}`,
          status: 'pending',
          requestedAt: new Date().toISOString()
        };
        
        // Récupérer les demandes existantes
        const savedRequests = localStorage.getItem(USER_REQUESTS_STORAGE_KEY);
        const existingRequests = savedRequests ? JSON.parse(savedRequests) : [];
        
        // Ajouter la nouvelle demande
        const updatedRequests = [newRequest, ...existingRequests];
        
        // Sauvegarder dans localStorage
        localStorage.setItem(USER_REQUESTS_STORAGE_KEY, JSON.stringify(updatedRequests));
        
        resolve(newRequest);
      }, 500);
    });
  },
  
  // Approuver une demande
  approveRequest(requestId: string, adminId: string): Promise<UserCreationRequest> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Récupérer les demandes existantes
        const savedRequests = localStorage.getItem(USER_REQUESTS_STORAGE_KEY);
        const existingRequests = savedRequests ? JSON.parse(savedRequests) : [];
        
        // Trouver la demande à approuver
        const requestIndex = existingRequests.findIndex((req: UserCreationRequest) => req.id === requestId);
        
        if (requestIndex === -1) {
          reject(new Error('Demande non trouvée'));
          return;
        }
        
        // Mettre à jour la demande
        const request = existingRequests[requestIndex];
        
        if (request.status !== 'pending') {
          reject(new Error('Cette demande a déjà été traitée'));
          return;
        }
        
        // Générer un mot de passe temporaire
        const temporaryPassword = generateTemporaryPassword();
        
        const approvedRequest: UserCreationRequest = {
          ...request,
          status: 'approved',
          approvedBy: adminId,
          approvedAt: new Date().toISOString(),
          temporaryPassword
        };
        
        // Mettre à jour la liste des demandes
        existingRequests[requestIndex] = approvedRequest;
        
        // Sauvegarder dans localStorage
        localStorage.setItem(USER_REQUESTS_STORAGE_KEY, JSON.stringify(existingRequests));
        
        resolve(approvedRequest);
      }, 500);
    });
  },
  
  // Rejeter une demande
  rejectRequest(requestId: string, adminId: string, rejectionReason: string): Promise<UserCreationRequest> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Récupérer les demandes existantes
        const savedRequests = localStorage.getItem(USER_REQUESTS_STORAGE_KEY);
        const existingRequests = savedRequests ? JSON.parse(savedRequests) : [];
        
        // Trouver la demande à rejeter
        const requestIndex = existingRequests.findIndex((req: UserCreationRequest) => req.id === requestId);
        
        if (requestIndex === -1) {
          reject(new Error('Demande non trouvée'));
          return;
        }
        
        // Mettre à jour la demande
        const request = existingRequests[requestIndex];
        
        if (request.status !== 'pending') {
          reject(new Error('Cette demande a déjà été traitée'));
          return;
        }
        
        const rejectedRequest: UserCreationRequest = {
          ...request,
          status: 'rejected',
          rejectedBy: adminId,
          rejectedAt: new Date().toISOString(),
          rejectionReason
        };
        
        // Mettre à jour la liste des demandes
        existingRequests[requestIndex] = rejectedRequest;
        
        // Sauvegarder dans localStorage
        localStorage.setItem(USER_REQUESTS_STORAGE_KEY, JSON.stringify(existingRequests));
        
        resolve(rejectedRequest);
      }, 500);
    });
  }
};

export default mockUserRequestService;
