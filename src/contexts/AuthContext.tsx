import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import authService from '@/services/api/authService';
import { UserRole } from '@/types/auth';
import logService from '@/services/api/logService';
import { toast } from '@/components/ui/use-toast';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: 'active' | 'inactive' | 'pending';
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
  phoneNumber?: string;
  department?: string;
  position?: string;
  avatar?: string;
  qrToken?: string;
}

interface LoginCredentials {
  identifier: string;
  password: string;
  rememberMe?: boolean;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<boolean>;
  logout: () => void;
  refreshToken: () => Promise<boolean>;
  updateUserProfile: (userData: Partial<User>) => Promise<void>;
  getDashboardPath: (role?: UserRole) => string;
  authenticateFromToken: (token: string, rawUser: any) => void;
}

interface AuthProviderProps {
  children: ReactNode;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Vérifier la session existante au chargement initial
  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log('Vérification de la session existante...');
        const currentUser = authService.getCurrentUser();
        console.log('Utilisateur récupéré du stockage:', currentUser);
        if (currentUser) {
          // S'assurer que l'utilisateur a tous les champs requis
          const userWithDefaults: User = {
            id: currentUser.id,
            email: currentUser.email || '',
            fullName: currentUser.fullName || '',
            role: normalizeRole(currentUser.role),
            status: currentUser.status || 'active',
            lastLogin: currentUser.lastLogin,
            createdAt: currentUser.createdAt || new Date().toISOString(),
            updatedAt: currentUser.updatedAt || new Date().toISOString(),
            phoneNumber: currentUser.phoneNumber,
            department: currentUser.department,
            position: currentUser.position,
            avatar: currentUser.avatar,
            qrToken: currentUser.qrToken || currentUser.qr_token
          };
          setUser(userWithDefaults);
        }
      } catch (e) {
        console.error('Erreur lors de la vérification de l\'authentification', e);
        authService.logout();
      } finally {
        setIsLoading(false);
        setIsInitialized(true);
      }
    };

    checkAuth();
  }, []);

  // Redirection après authentification
  useEffect(() => {
    if (!isLoading && isInitialized) {
      console.log('Vérification de la redirection...');
      console.log('Utilisateur actuel:', user);
      console.log('Chemin actuel:', location.pathname);
      
      const isAuthPage = ['/login', '/'].includes(location.pathname);
      const isRestrictedPage = ['/admin', '/superviseur', '/ta'].some(prefix => 
        location.pathname.startsWith(prefix)
      );

      if (user) {
        console.log('Utilisateur connecté détecté, redirection en cours...');
        console.log('Rôle de l\'utilisateur:', user.role);
        // Rediriger depuis la page de connexion vers le tableau de bord approprié
        if (isAuthPage) {
          const redirectPath = getDashboardPath(user.role);
          navigate(redirectPath, { replace: true });
        }
      } else if (!user && isRestrictedPage) {
        // Rediriger vers la page de connexion si non authentifié
        navigate('/login', { 
          state: { from: location },
          replace: true 
        });
      }
    }
  }, [user, isLoading, isInitialized, location, navigate]);

  // Afficher un rappel de changement de mot de passe après la première connexion
  useEffect(() => {
    if (!user) return;
    try {
      const key = `pwd_notice_pending_${user.id}`;
      const shouldNotify = localStorage.getItem(key) === '1';
      if (shouldNotify) {
        toast({
          title: 'Sécurité',
          description: 'Veuillez changer votre mot de passe réel dans Profil.',
        });
        localStorage.removeItem(key);
      }
    } catch {}
  }, [user?.id]);

  // Vérifie si l'utilisateur est un administrateur (Super Admin ou Admin)
  const isAdminUser = (role?: UserRole): boolean => {
    return role === 'Super Admin' || role === 'Admin';
  };

  // Vérifie si l'utilisateur doit voir son profil personnalisé en fonction de son rôle
  // Seuls les Super Admin et Admin voient le tableau de bord complet
  const shouldShowCustomProfile = (role?: UserRole): boolean => {
    // Tous les rôles sauf Super Admin et Admin voient leur profil personnalisé
    return role !== 'Super Admin' && role !== 'Admin';
  };

  // Normaliser les rôles provenant de l'API/mock vers les rôles internes
  const normalizeRole = (role?: string): UserRole => {
    switch (role) {
      case 'Super Admin':
      case 'Admin':
      case 'Superviseur':
      case 'Téléopérateur':
      case 'Quality Control':
      case 'Chef de projet':
      case 'MSU':
      case 'Field':
      case 'DP/Scripting':
        return role as UserRole;
      case 'TA':
        return 'Téléopérateur';
      default:
        return 'Téléopérateur';
    }
  };

  // Fonction utilitaire pour obtenir le chemin du tableau de bord en fonction du rôle
  const getDashboardPath = (role?: UserRole): string => {
    // Redirection basée sur le rôle de l'utilisateur
    if (role === 'Super Admin' || role === 'Admin') {
      // Seuls les admins voient le tableau de bord complet
      return '/admin/dashboard';
    } else if (role === 'Superviseur') {
      // Superviseur
      return '/supervisor/dashboard';
    } else if (role === 'Quality Control') {
      // QC dédié
      return '/qc/dashboard';
    } else if (role === 'Téléopérateur') {
      return '/ta/dashboard';
    } else if (role === 'Chef de projet') {
      return '/rp/dashboard';
    } else {
      // Autres rôles (Chef de projet, MSU, Field, DP/Scripting) ont un espace utilisateur générique
      return '/user/dashboard';
    }
  };

  const login = async (credentials: LoginCredentials): Promise<boolean> => {
    console.log('Tentative de connexion avec les identifiants:', credentials.identifier);
    setIsLoading(true);
    setError(null);

    try {
      const response = await authService.login(credentials);
      console.log('Réponse de connexion réussie:', response);
      
      // Créer un utilisateur avec tous les champs requis (sans propager un rôle incompatible)
      const userWithDefaults: User = {
        id: response.user.id,
        email: response.user.email || '',
        fullName: response.user.fullName || '',
        role: normalizeRole((response.user as any).role),
        status: 'active', // Valeur par défaut
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastLogin: response.user.lastLogin,
        qrToken: (response.user as any).qrToken || (response.user as any).qr_token
      };
      
      setUser(userWithDefaults);
      console.log('Utilisateur défini dans le contexte:', userWithDefaults);
      // Journaliser la connexion en DB (Async)
      try {
        await logService.addLogin(userWithDefaults.id, userWithDefaults.fullName, userWithDefaults.role);
      } catch (e) {
        console.warn('Impossible d\'écrire le journal de connexion:', e);
      }
      
      // Redirection vers le tableau de bord approprié basé sur le rôle
      const dashboardPath = getDashboardPath(userWithDefaults.role);
      navigate(dashboardPath, { replace: true });
      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Une erreur est survenue lors de la connexion';
      setError(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = useCallback(() => {
    try {
      if (user) {
        // Déconnexion asynchrone (non-bloquante pour l'UX immédiate mais lancée)
        logService.addLogout(user.id, user.fullName, user.role).catch(e => 
          console.warn('Impossible d\'écrire le journal de déconnexion:', e)
        );
      }
    } catch (e) {
      console.warn('Erreur lors de la déconnexion:', e);
    }
    authService.logout();
    setUser(null);
    navigate('/login');
  }, [navigate, user]);
  
  const updateUserProfile = async (userData: Partial<User>): Promise<void> => {
    if (!user) return;
    
    try {
      // Mettre à jour l'utilisateur dans le state
      setUser(prev => ({
        ...prev!,
        ...userData,
      }));
      
      // Mettre à jour le stockage local/session
      const storage = localStorage.getItem('user') ? localStorage : sessionStorage;
      const currentUser = JSON.parse(storage.getItem('user') || '{}');
      storage.setItem('user', JSON.stringify({ ...currentUser, ...userData }));
      
    } catch (error) {
      console.error('Erreur lors de la mise à jour du profil', error);
      throw error;
    }
  };

  // Rafraîchir le jeton d'authentification (si nécessaire)
  const refreshToken = useCallback(async (): Promise<boolean> => {
    try {
      const result = await authService.refreshToken();
      if (result.token) {
        // Mettre à jour le token dans le stockage
        const storage = localStorage.getItem('authToken') ? localStorage : sessionStorage;
        storage.setItem('authToken', result.token);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Erreur lors du rafraîchissement du jeton:', error);
      logout();
      return false;
    }
  }, [logout]);

  const authenticateFromToken = useCallback((token: string, rawUser: any) => {
    try {
      const normalizedUser: User = {
        id: rawUser.id || rawUser.userId,
        email: rawUser.email || "",
        fullName: rawUser.fullName || rawUser.full_name || rawUser.name || "",
        role: normalizeRole(rawUser.role),
        status: rawUser.status || "active",
        lastLogin: rawUser.lastLogin,
        createdAt: rawUser.createdAt || new Date().toISOString(),
        updatedAt: rawUser.updatedAt || new Date().toISOString(),
        phoneNumber: rawUser.phoneNumber,
        department: rawUser.department,
        position: rawUser.position,
        avatar: rawUser.avatar,
        qrToken: rawUser.qrToken || rawUser.qr_token
      };

      // Stockage comme dans authService.login (localStorage par défaut)
      localStorage.setItem("authToken", token);
      localStorage.setItem("user", JSON.stringify(normalizedUser));

      setUser(normalizedUser);
      setError(null);
    } catch (e) {
      console.error("Erreur authenticateFromToken:", e);
    }
  }, []);

  // Valeur du contexte
  const contextValue = {
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    login,
    logout,
    refreshToken,
    updateUserProfile,
    getDashboardPath, // Exposer la fonction dans le contexte
    authenticateFromToken,
  };

  // Afficher un indicateur de chargement pendant l'initialisation
  if (isLoading && !isInitialized) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthProvider;
