import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  ListChecks,
  Calendar,
  MessageSquare,
  MoreHorizontal,
  BarChart2,
  BarChart3,
  FileText,
  Settings,
  User,
  Bell,
  LogOut,
  Users,
  Shield,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useMobileOptimization } from '@/hooks/use-mobile-optimization';
import { ADMIN_UI_ROLES } from '@/config/dgapReference';
import { NotificationBell } from '@/components/NotificationBell';

// ─── Types ───────────────────────────────────────────────────────────────────
interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  roles?: string[];
}

// ─── Définition de tous les items disponibles ─────────────────────────────
const ALL_NAV_ITEMS: NavItem[] = [
  { id: 'home',          label: 'Tableau de bord', icon: Home,          path: '/' },
  { id: 'tasks',         label: 'Tâches',          icon: ListChecks,    path: '/tasks' },
  { id: 'calendar',      label: 'Pointage',         icon: Calendar,      path: '/calendar' },
  { id: 'messages',      label: 'Messages',         icon: MessageSquare, path: '/messages' },
  { id: 'notifications', label: 'Notifications',    icon: Bell,          path: '/notifications' },
  { id: 'dashboard',     label: 'Missions',         icon: BarChart2,     path: '/projects' },
  { id: 'analytics', label: 'Statistiques',     icon: BarChart3,     path: '/analytics' },
  { id: 'documents', label: 'Docs',             icon: FileText,      path: '/documents' },
  { id: 'users',     label: 'Utilisateurs', icon: Users,       path: '/admin/user-management', roles: ADMIN_UI_ROLES },
  { id: 'settings',  label: 'Paramètres', icon: Settings,      path: '/settings' },
  { id: 'profile',   label: 'Profil',     icon: User,          path: '/user/profile' },
];

// Nombre maximum d'items affichés dans la barre (hors bouton "Plus")
const MAX_VISIBLE = 4;

// ─── Composant ───────────────────────────────────────────────────────────────
export function MobileNav() {
  const navigate = useNavigate();
  // useLocation() dérive l'onglet actif à chaque render : pas de désync possible
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const { isMobile, isTablet } = useMobileOptimization();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!isMobile && !isTablet) return null;

  // Filtrer selon le rôle utilisateur
  const userRole = user?.role ?? '';
  const visibleItems = ALL_NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(userRole)
  );

  // Les 4 premiers vont dans la barre, le reste dans le drawer "Plus"
  const barItems   = visibleItems.slice(0, MAX_VISIBLE);
  const extraItems = visibleItems.slice(MAX_VISIBLE);

  const isActive = (path: string): boolean => {
    if (path === '/') return pathname === '/' || pathname === '/admin/dashboard';
    return pathname === path || pathname.startsWith(path + '/');
  };

  const handleNav = (path: string) => {
    navigate(path);
    setDrawerOpen(false);
  };

  const handleLogout = () => {
    logout?.();
    navigate('/login');
  };

  return (
    <>
      {/* ── Header mobile ─────────────────────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">MJ</span>
            </div>
            <div>
              <h1 className="text-base font-semibold text-gray-900">Pointage MJ</h1>
              <p className="text-xs text-gray-500">
                Bonjour {user?.fullName?.split(' ')[0]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell />
            <button
              className="p-2 rounded-full hover:bg-gray-100"
              aria-label="Profil utilisateur"
              onClick={() => handleNav('/user/profile')}
            >
              <User className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>
      </header>

      {/* ── Barre de navigation bottom (max 4 + bouton Plus) ──────────── */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200"
        aria-label="Navigation principale"
      >
        {/*
          On utilise flex avec overflow-hidden pour éviter le débordement
          sur petits écrans (375px). Chaque item a flex-1 avec min-w-0.
        */}
        <div className="flex items-stretch overflow-hidden px-1 py-1">
          {barItems.map((item) => {
            const Icon  = item.icon;
            const active = isActive(item.path);

            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.path)}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex flex-col items-center justify-center gap-0.5 flex-1 min-w-0',
                  'py-2 px-1 rounded-lg transition-all',
                  active
                    ? 'bg-primary/10 text-primary'
                    : 'text-gray-500 hover:bg-gray-50',
                ].join(' ')}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className="text-[10px] font-medium truncate w-full text-center leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}

          {/* Bouton "Plus" — visible uniquement si des items débordent */}
          {extraItems.length > 0 && (
            <button
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              aria-haspopup="dialog"
              className={[
                'flex flex-col items-center justify-center gap-0.5 flex-1 min-w-0',
                'py-2 px-1 rounded-lg transition-all',
                drawerOpen
                  ? 'bg-primary/10 text-primary'
                  : 'text-gray-500 hover:bg-gray-50',
              ].join(' ')}
            >
              <MoreHorizontal className="w-5 h-5 flex-shrink-0" />
              <span className="text-[10px] font-medium leading-tight">Plus</span>
            </button>
          )}
        </div>
      </nav>

      {/* ── Drawer "Plus" ─────────────────────────────────────────────── */}
      {drawerOpen && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 z-[60] bg-black/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />

          {/* Sheet bottom */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu complet"
            className="
              fixed bottom-0 left-0 right-0 z-[70]
              bg-white rounded-t-2xl shadow-xl
              pb-safe
            "
          >
            {/* Poignée */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 bg-gray-300 rounded-full" />
            </div>

            <div className="flex items-center justify-between px-4 pb-2">
              <span className="text-sm font-semibold text-gray-700">Navigation</span>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-100"
                aria-label="Fermer"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 px-4 pb-4">
              {extraItems.map((item) => {
                const Icon   = item.icon;
                const active = isActive(item.path);

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.path)}
                    aria-current={active ? 'page' : undefined}
                    className={[
                      'flex flex-col items-center gap-1 py-3 rounded-xl transition-all',
                      active
                        ? 'bg-primary/10 text-primary'
                        : 'text-gray-600 hover:bg-gray-50',
                    ].join(' ')}
                  >
                    <Icon className="w-6 h-6" />
                    <span className="text-[10px] font-medium text-center leading-tight">
                      {item.label}
                    </span>
                  </button>
                );
              })}

              {/* Déconnexion toujours disponible dans le drawer */}
              <button
                onClick={handleLogout}
                className="flex flex-col items-center gap-1 py-3 rounded-xl text-red-500 hover:bg-red-50 transition-all"
              >
                <LogOut className="w-6 h-6" />
                <span className="text-[10px] font-medium leading-tight">Quitter</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Espacement pour que le contenu ne soit pas masqué par header+nav */}
      <div className="pt-16 pb-20" />
    </>
  );
}
