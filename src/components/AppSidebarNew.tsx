import { useState } from "react";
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
} from "lucide-react";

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
    title: "Accueil",
    url: "/",
    icon: BarChart2,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Chef de projet', 'Téléopérateur', 'Quality Control', 'MSU', 'Field', 'DP/Scripting'],
    category: 'Général'
  },
  {
    title: "Messages",
    url: "/messages",
    icon: MessageSquare,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control', 'TA', 'Téléopérateur', 'Chef de projet', 'MSU', 'Field', 'DP/Scripting'],
    category: 'Général'
  },
  {
    title: "Calendrier",
    url: "/calendar",
    icon: Calendar,
    roles: ['Super Admin', 'Admin'],
    category: 'Général'
  },
  {
    title: "Tâches",
    url: "/tasks",
    icon: ListChecks,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control', 'TA', 'Téléopérateur', 'Chef de projet', 'MSU', 'Field', 'DP/Scripting'],
    category: 'Général'
  },
  {
    title: "Documents",
    url: "/documents",
    icon: FileText,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control', 'TA', 'Téléopérateur', 'Chef de projet', 'MSU', 'Field', 'DP/Scripting'],
    category: 'Général'
  },
  {
    title: "Rapports",
    url: "/reports",
    icon: FileBarChart2,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control'],
    category: 'Général'
  },
  // Administration (top-level, plus de sous-menu)
  {
    title: "Utilisateurs",
    url: "/admin/user-management",
    icon: Users,
    roles: ['Super Admin', 'Admin'],
    category: 'Administration'
  },
  {
    title: "Rôles",
    url: "/admin/roles",
    icon: UserCog,
    roles: ['Super Admin', 'Admin'],
    category: 'Administration'
  },
  {
    title: "Permissions",
    url: "/admin/permissions",
    icon: Lock,
    roles: ['Super Admin', 'Admin'],
    category: 'Administration'
  },
  {
    title: "Système",
    url: "/admin/settings",
    icon: Sliders,
    roles: ['Super Admin', 'Admin'],
    category: 'Administration'
  },
  {
    title: "Demandes",
    url: "/supervisor/requests",
    icon: UserCog,
    roles: ['Superviseur', 'Quality Control'],
    category: 'Supervision'
  },
  {
    title: "Paramètres",
    url: "/settings",
    icon: Settings,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control', 'TA', 'Téléopérateur', 'Chef de projet', 'MSU', 'Field', 'DP/Scripting'],
    category: 'Compte'
  },
  {
    title: "Aide",
    url: "/help",
    icon: HelpCircle,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control'],
    category: 'Compte'
  },
  {
    title: "Mon Profil",
    url: "/user/profile",
    icon: User,
    roles: ['TA', 'Téléopérateur', 'Chef de projet', 'Quality Control', 'MSU', 'Field', 'DP/Scripting'],
    category: 'Compte'
  },
  {
    title: "Déconnexion",
    url: "#",
    icon: LogOutIcon,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'TA', 'Téléopérateur', 'Chef de projet', 'MSU', 'Field', 'DP/Scripting'],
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
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [openSubmenu] = useState<string | null>(null);
  const { state } = useSidebar();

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

  // Filtrer les éléments de menu en fonction du rôle et grouper par catégories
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
      <div className="relative flex flex-col h-full overflow-y-auto bg-slate-900 p-4 space-y-4 w-64">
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
                 <img src="/image.png" alt="Ipsos" className="h-8 w-auto" />
                 <h1 className="text-lg font-bold">Admin TA</h1>
               </div>
               {/* Bouton fermer — mobile uniquement */}
               <button
                 onClick={onCloseMobile}
                 className="
    md:hidden absolute top-3 right-3
    p-1.5 rounded-lg text-slate-400
    hover:bg-slate-700 hover:text-white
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
          ) : (
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold mx-auto md:mx-0">
              AT
            </div>
          )}
        </div>

        {/* Menu de navigation */}
        <div className="relative flex flex-col h-full overflow-y-auto bg-slate-900">
          <SidebarMenu>
            <SidebarGroup>
              {categories.map((cat) => {
                const items = filteredMenuItems.filter(i => i.category === cat.key);
                if (items.length === 0) return null;
                return (
                  <div key={cat.key} className={cn("mb-1.5", cat.key === 'Général' ? "md:hidden" : "")}>
                    {!isCollapsed && (
                      <div className="px-3 pt-3 pb-1 text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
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
                                        ? "bg-primary/10 text-primary"
                                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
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
                                      <span className="ml-auto bg-primary text-primary-foreground text-xs font-medium px-2 py-0.5 rounded-full">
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
        <div className="border-t p-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-lg font-semibold",
                  user.role === 'Super Admin' || user.role === 'Admin'
                    ? "bg-red-100 text-red-600"
                    : user.role === 'Superviseur'
                    ? "bg-blue-100 text-blue-600"
                    : "bg-green-100 text-green-600"
                )}
              >
                {user.fullName?.charAt(0) || user.email?.charAt(0) || 'U'}
              </div>
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background"></div>
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {user.fullName || user.email}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {user.role}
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
