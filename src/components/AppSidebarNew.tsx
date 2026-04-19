import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { cn, formatDateTime } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/use-toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

// Icons
import {
  BarChart2,
  BarChart3,
  MessageSquare,
  Calendar,
  ListChecks,
  FileText,
  FileBarChart2,
  Shield,
  Settings,
  HelpCircle,
  LogOut as LogOutIcon,
  ChevronLeft,
  ChevronRight,
  Users,
  UserCog,
  Lock,
  Sliders,
  Bell,
  User,
  Clock,
} from "lucide-react";
import { ScalesMark } from "@/components/institutional";
import { formatRoleLabel } from "@/lib/roleLabels";
import {
  ADMIN_UI_ROLES,
  ALL_APP_ROLES,
  HELP_NAV_ROLES,
  PROFILE_NAV_ROLES,
  REPORTS_NAV_ROLES,
  SUPERVISION_REQUESTS_NAV_ROLES,
} from "@/config/dgapReference";

// Types pour les éléments de menu
type MenuItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
  onClick?: () => void;
  badge?: number | string;
  disabled?: boolean;
  category: 'Général' | 'Supervision' | 'Administration' | 'Compte';
};

// Fonction pour vérifier si l'utilisateur n'est pas administratif
const isStandardUser = (role?: string): boolean => {
  return role !== 'Super Admin' && role !== 'Admin' && role !== 'Superviseur';
};

// Éléments de menu selon les rôles
const menuItems: MenuItem[] = [
  {
    title: "Tableau de bord",
    url: "/",
    icon: BarChart2,
    roles: ALL_APP_ROLES,
    category: 'Général'
  },
  {
    title: "Messages",
    url: "/messages",
    icon: MessageSquare,
    roles: ALL_APP_ROLES,
    category: 'Général'
  },
  {
    title: "Notifications",
    url: "/notifications",
    icon: Bell,
    roles: ALL_APP_ROLES,
    category: 'Général'
  },
  {
    title: "Pointage",
    url: "/calendar",
    icon: Calendar,
    roles: ALL_APP_ROLES,
    category: 'Général'
  },
  {
    title: "Tâches",
    url: "/tasks",
    icon: ListChecks,
    roles: ALL_APP_ROLES,
    category: 'Général'
  },
  {
    title: "Missions",
    url: "/projects",
    icon: FileBarChart2,
    roles: ALL_APP_ROLES,
    category: 'Général'
  },
  {
    title: "Statistiques",
    url: "/analytics",
    icon: BarChart3,
    roles: ALL_APP_ROLES,
    category: 'Général'
  },
  {
    title: "Rapports",
    url: "/reports",
    icon: FileBarChart2,
    roles: REPORTS_NAV_ROLES,
    category: 'Général'
  },
  // Administration (top-level, plus de sous-menu)
  {
    title: "Utilisateurs",
    url: "/admin/user-management",
    icon: Users,
    roles: ADMIN_UI_ROLES,
    category: 'Administration'
  },
  {
    title: "Rôles",
    url: "/admin/roles",
    icon: UserCog,
    roles: ADMIN_UI_ROLES,
    category: 'Administration'
  },
  {
    title: "Permissions",
    url: "/admin/permissions",
    icon: Lock,
    roles: ADMIN_UI_ROLES,
    category: 'Administration'
  },
  {
    title: "Système",
    url: "/admin/settings",
    icon: Sliders,
    roles: ADMIN_UI_ROLES,
    category: 'Administration'
  },
  {
    title: "Demandes",
    url: "/supervisor/requests",
    icon: UserCog,
    roles: SUPERVISION_REQUESTS_NAV_ROLES,
    category: 'Supervision'
  },
  {
    title: "Paramètres",
    url: "/settings",
    icon: Settings,
    roles: ALL_APP_ROLES,
    category: 'Compte'
  },
  {
    title: "Aide",
    url: "/help",
    icon: HelpCircle,
    roles: HELP_NAV_ROLES,
    category: 'Compte'
  },
  {
    title: "Mon Profil",
    url: "/user/profile",
    icon: User,
    roles: PROFILE_NAV_ROLES,
    category: 'Compte'
  },
  {
    title: "Déconnexion",
    url: "#",
    icon: LogOutIcon,
    roles: ALL_APP_ROLES,
    category: 'Compte',
    onClick: undefined // Géré par handleLogout dans le composant
  }
];

interface AppSidebarNewProps {
  onCloseMobile?: () => void;
}

export function AppSidebarNew({ onCloseMobile }: AppSidebarNewProps = {}) {
  const { user, logout } = useAuth() || {};
  const navigate = useNavigate();
  const location = useLocation();
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const stored = localStorage.getItem('sidebar-collapsed');
    // Par défaut ouvert (false) si aucune préférence enregistrée
    return stored !== null ? stored === 'true' : false;
  });
  const [openSubmenu] = useState<string | null>(null);
  const { state } = useSidebar();

  // Persister l'état collapsed dans localStorage
  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', String(isCollapsed));
  }, [isCollapsed]);

  const toggleCollapsed = () => setIsCollapsed((prev) => !prev);

  // Vérifier si un élément de menu est actif
  const isActive = (path: string) => {
    // Gérer le cas spécial de la racine '/'
    if (path === '/') {
      return (
        location.pathname === '/' ||
        location.pathname === '/admin/dashboard' ||
        location.pathname === '/supervisor/dashboard' ||
        location.pathname === '/ta/dashboard'
      );
    }
    // Vérifier si le chemin actuel commence par le chemin de l'élément
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  // Gérer le clic sur un élément de menu
  const handleMenuItemClick = (item: MenuItem) => {
    if (item.title === "Déconnexion") {
      // Gérer spécifiquement la déconnexion
      handleLogout();
    } else if (item.onClick) {
      item.onClick();
    } else if (item.url.startsWith('http')) {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    } else if (item.url === '#') {
      // Ne rien faire pour les liens vides
      return;
    } else {
      // Naviguer vers l'URL spécifiée
      navigate(item.url);
    }
  };

  // Fonction de déconnexion
  const handleLogout = () => {
    if (logout) {
      logout();
      toast({
        title: "Déconnexion réussie",
        description: "Vous avez été déconnecté avec succès.",
      });
      try { navigate('/login'); } catch {}
    }
  };

  // Filtrer les éléments de menu en fonction du rôle uniquement.
  // Pas de liste blanche restrictive — chaque item déclare déjà ses `roles`.
  // Les admins (DGAP-DIR, DGAP-DC-*, …) voient leurs sections Administration.
  const filteredMenuItems = menuItems.filter(
    (item) => item.roles?.includes(user?.role || '') && !item.disabled
  );

  const categories: Array<{ key: MenuItem['category']; label: string }> = [
    { key: 'Général', label: 'Général' },
    { key: 'Supervision', label: 'Supervision' },
    { key: 'Administration', label: 'Administration' },
  ];

  if (!user) {
    return (
      <div className="relative flex flex-col h-full overflow-y-auto bg-emerald-950 p-4 space-y-4 w-64">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded-md" />
        ))}
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={0}>
      <Sidebar
        className={cn(
          "w-64 border-r transition-all duration-300 flex flex-col h-full bg-background",
          isCollapsed && "md:w-14 w-64"
        )}
      >
        <div className="relative flex items-center justify-between p-4 border-b h-16">
          {!isCollapsed ? (
            <div className="flex justify-between items-center w-full">
               <div className="flex items-center gap-2">
                 <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
                   <ScalesMark className="h-4 w-4 text-white" />
                 </span>
                 <h1 className="truncate text-base font-bold text-white">Pointage MJ</h1>
               </div>
               <div className="flex items-center gap-1">
                 {/* Bouton collapse — desktop uniquement */}
                 <button
                   onClick={toggleCollapsed}
                   className="
                     hidden md:flex
                     p-1.5 rounded-lg text-emerald-100/70
                     hover:bg-emerald-900 hover:text-white
                     transition-colors
                   "
                   aria-label="Réduire la barre latérale"
                 >
                   <ChevronLeft className="w-4 h-4" />
                 </button>
                 {/* Bouton fermer — mobile uniquement */}
                 <button
                   onClick={onCloseMobile}
                   className="
                     md:hidden
                     p-1.5 rounded-lg text-emerald-100/70
                     hover:bg-emerald-900 hover:text-white
                     transition-colors
                   "
                   aria-label="Fermer le menu"
                 >
                   <svg
                     className="w-4 h-4"
                     fill="none"
                     stroke="currentColor"
                     viewBox="0 0 24 24"
                   >
                     <path
                       strokeLinecap="round"
                       strokeLinejoin="round"
                       strokeWidth={2}
                       d="M6 18L18 6M6 6l12 12"
                     />
                   </svg>
                 </button>
               </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 w-full">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                AT
              </div>
              {/* Bouton expand — desktop uniquement */}
              <button
                onClick={toggleCollapsed}
                className="
                  hidden md:flex
                  p-1.5 rounded-lg text-emerald-100/70
                  hover:bg-emerald-900 hover:text-white
                  transition-colors
                "
                aria-label="Déplier la barre latérale"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Menu de navigation */}
        <div className="relative flex flex-col h-full overflow-y-auto bg-emerald-950">
          <SidebarMenu>
            <SidebarGroup>
              {categories.map((cat) => {
                const items = filteredMenuItems.filter(i => i.category === cat.key);
                if (items.length === 0) return null;
                return (
                  <div key={cat.key} className="mb-1.5">
                    {!isCollapsed && (
                      <div className="px-3 pt-3 pb-1 text-[10px] font-medium text-emerald-400/90 uppercase tracking-wide">
                        {cat.label}
                      </div>
                    )}
                    {items.map((item) => {
                      const isItemActive = isActive(item.url);
                      return (
                        <div key={item.url} className="relative group">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div>
                                <SidebarMenuItem>
                                  <button
                                    onClick={() => {
                                      handleMenuItemClick(item);
                                      if (onCloseMobile) onCloseMobile();
                                    }}
                                    className={cn(
                                      "flex items-center w-full px-3 py-2 text-xs font-medium rounded-md transition-colors",
                                      isItemActive
                                        ? "bg-white/15 text-white"
                                        : "text-emerald-100/85 hover:bg-emerald-900/70 hover:text-white",
                                      item.disabled && "opacity-50 cursor-not-allowed"
                                    )}
                                    disabled={item.disabled}
                                  >
                                    <item.icon
                                      className={cn(
                                        "w-4 h-4 flex-shrink-0",
                                        !isCollapsed && "mr-2"
                                      )}
                                    />
                                    {!isCollapsed && (
                                      <span className="flex-1 text-left">
                                        {item.title}
                                      </span>
                                    )}
                                    {item.badge && (
                                      <span className="ml-auto bg-amber-500/30 text-amber-50 text-xs font-medium px-2 py-0.5 rounded-full">
                                        {item.badge}
                                      </span>
                                    )}
                                  </button>
                                </SidebarMenuItem>
                              </div>
                            </TooltipTrigger>
                            {/* Désactivation du tooltip standard en mode compact, on utilise une pastille personnalisée */}
                          </Tooltip>
                          {isCollapsed && (
                            <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-2 hidden group-hover:flex opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition duration-150">
                              <div className="rounded-full bg-white ring-1 ring-border shadow-md px-3 py-1 text-[11px] font-medium whitespace-nowrap">
                                {item.title}
                                {item.badge && (
                                  <span className="ml-2 bg-primary/10 text-primary px-1.5 py-0.5 rounded-full text-[10px]">{item.badge}</span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </SidebarGroup>
          </SidebarMenu>
        </div>

        {/* Section utilisateur */}
        <div className="border-t border-emerald-800/80 p-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-lg font-semibold",
                  user.role === 'Super Admin' || user.role === 'Admin' || user.role === 'DGAP-DIR'
                    ? "bg-amber-500/25 text-amber-50"
                    : user.role === 'Superviseur'
                    ? "bg-emerald-400/25 text-emerald-50"
                    : "bg-white/15 text-white"
                )}
              >
                {user.fullName?.charAt(0) || user.email?.charAt(0) || 'U'}
              </div>
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background"></div>
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {user.fullName || user.email}
                </p>
                <p className="text-xs text-emerald-200/80 truncate" title={user.role}>
                  {formatRoleLabel(user.role)}
                </p>
               <div className="mt-2 text-xs text-muted-foreground flex items-center">
                <Clock className="h-3 w-3 mr-1" />
                Dernière connexion: {formatDateTime(user.lastLogin)}
              </div>
              </div>
            )}
          </div>
        </div>
      </Sidebar>
    </TooltipProvider>
  );
}

export default AppSidebarNew;
