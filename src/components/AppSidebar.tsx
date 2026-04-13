import { useState, useEffect } from "react";
import { 
  BarChart3, 
  Users, 
  Plus,
  Home,
  MessageSquare,
  UserPlus,
  ListChecks,
  LogOut,
  User as UserIcon,
  Lock,
  Settings,
  Clock,
  AlertTriangle,
  Bell,
  FileText,
  HelpCircle,
  BarChart2,
  Mail,
  Calendar,
  FileCheck,
  FileSearch,
  FileBarChart2,
  Shield,
  Sliders,
  UserCog,
  LogOut as LogOutIcon,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { cn, formatDateTime } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/use-toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

// Types pour les éléments de navigation
type MenuItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
  onClick?: () => void;
  isActive?: boolean;
  badge?: number | string;
  disabled?: boolean;
};

// Éléments de navigation communs
const commonItems: MenuItem[] = [
  {
    title: "Tableau de bord",
    url: "/dashboard",
    icon: BarChart2,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control', 'TA']
  },
  {
    title: "Messages",
    url: "/messages",
    icon: MessageSquare,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control', 'TA']
  },
  {
    title: "Calendrier",
    url: "/calendar",
    icon: Calendar,
    roles: ['Super Admin', 'Admin', 'TA']
  },
  {
    title: "Tâches",
    url: "/tasks",
    icon: ListChecks,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control', 'TA']
  },
  {
    title: "Documents",
    url: "/documents",
    icon: FileText,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control', 'TA']
  },
  {
    title: "Rapports",
    url: "/reports",
    icon: FileBarChart2,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control']
  },
  {
    title: "Administration",
    url: "/admin",
    icon: Shield,
    roles: ['Super Admin', 'Admin'],
    disabled: false
  },
  {
    title: "Paramètres",
    url: "/settings",
    icon: Settings,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control', 'TA']
  },
  {
    title: "Aide",
    url: "/help",
    icon: HelpCircle,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control', 'TA']
  },
  {
    title: "Déconnexion",
    url: "#",
    icon: LogOutIcon,
    roles: ['Super Admin', 'Admin', 'Superviseur', 'Quality Control', 'TA'],
    onClick: () => {
      // Gérer la déconnexion
      const auth = useAuth();
      auth?.logout();
      toast({
        title: "Déconnexion réussie",
        description: "Vous avez été déconnecté avec succès.",
      });
    }
  }
];

// Sous-menus pour l'administration
const adminSubMenus = {
  admin: [
    { title: "Utilisateurs", url: "/admin/users", icon: Users },
    { title: "Rôles", url: "/admin/roles", icon: UserCog },
    { title: "Permissions", url: "/admin/permissions", icon: Lock },
    { title: "Paramètres", url: "/admin/settings", icon: Sliders },
    { title: "Journaux", url: "/admin/logs", icon: FileText },
  ]
};

// Filtrer les éléments en fonction du rôle de l'utilisateur
const getFilteredMenuItems = (userRole: string): MenuItem[] => {
  return commonItems.filter(item => 
    item.roles?.includes(userRole) && !item.disabled
  );
};

// Items de navigation pour le rôle Superviseur
const supervisorItems = [
  { 
    title: "Liste des TA sous charge", 
    url: "/superviseur/ta-list", 
    icon: ListChecks 
  },
  { 
    title: "Boîte à Messages", 
    url: "/superviseur/messages", 
    icon: MessageSquare 
  }
];

// Navigation items for TA role

export function AppSidebar() {
  const { user, logout } = useAuth() || {};
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null);
  const { state } = useSidebar();

  // Filtrer les éléments du menu en fonction du rôle de l'utilisateur
  const menuItems = getFilteredMenuItems(user?.role || 'TA');
  
  // Vérifier si un lien est actif
  const isActive = (path: string) => {
    return location.pathname.startsWith(path) && path !== '/';
  };

  // Gérer le clic sur un élément de menu
  const handleMenuItemClick = (item: MenuItem) => {
    if (item.onClick) {
      item.onClick();
    } else if (item.url.startsWith('http')) {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    } else if (item.url === '#') {
      // Ne rien faire pour les liens vides
      return;
    } else {
      navigate(item.url);
    }
  };

  // Gérer la déconnexion
  const handleLogout = () => {
    if (logout) {
      logout();
      toast({
        title: "Déconnexion réussie",
        description: "Vous avez été déconnecté avec succès.",
      });
      navigate("/login");
    }
  };

  // Basculer les sous-menus
  const toggleSubmenu = (url: string) => {
    setActiveSubmenu(activeSubmenu === url ? null : url);
  };

  // Vérifier si un sous-menu est actif
  const isSubmenuActive = (basePath: string) => {
    return location.pathname.startsWith(basePath);
  };

  // Afficher un indicateur de chargement
  if (isLoading || !user) {
    return (
      <div className="flex flex-col h-full p-4 space-y-4 w-64">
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
          "fixed inset-y-0 left-0 z-40 w-64 border-r transition-all duration-300 flex flex-col",
          isCollapsed && "w-20"
        )}
      >
        <SidebarContent>
          {/* En-tête avec logo et bouton de réduction */}
          <div className="flex items-center justify-between p-4 border-b h-16">
            {!isCollapsed ? (
              <h1 className="text-xl font-bold">Admin TA</h1>
            ) : (
              <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setIsCollapsed(!isCollapsed)}
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Contenu de la barre latérale */}
          <div className="flex-1 overflow-y-auto">
            <SidebarMenu>
              {menuItems.map((item) => {
                const isItemActive = isActive(item.url);
                const hasSubmenu = item.title === 'Administration' && user?.role === 'Admin';
                
                return (
                  <div key={item.url}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <SidebarMenuItem
                          className={cn(
                            "flex items-center justify-between w-full px-4 py-3 text-sm font-medium rounded-md transition-colors",
                            isItemActive || (hasSubmenu && isSubmenuActive(item.url))
                              ? "bg-primary/10 text-primary"
                              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                            item.disabled && "cursor-not-allowed opacity-50"
                          )}
                          onClick={() => {
                            if (hasSubmenu) {
                              toggleSubmenu(item.url);
                            } else {
                              handleMenuItemClick(item);
                            }
                          }}
                        >
                          <div className="flex items-center">
                            <item.icon className="h-5 w-5" />
                            {!isCollapsed && (
                              <span className="ml-3">{item.title}</span>
                            )}
                          </div>
                          {item.badge && (
                            <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                              {item.badge}
                            </span>
                          )}
                        </SidebarMenuItem>
                      </TooltipTrigger>
                      {isCollapsed && (
                        <TooltipContent side="right">
                          <p>{item.title}</p>
                        </TooltipContent>
                      )}
                    </Tooltip>

                    {/* Sous-menus */}
                    {hasSubmenu && (
                      <div className={cn("ml-8 mt-1 space-y-1 border-l-2 border-muted pl-3", isCollapsed && 'hidden')}>
                        {adminSubMenus.admin.map((subItem) => (
                          <SidebarMenuItem
                            key={subItem.url}
                            className={cn(
                              "group flex items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                              isActive(subItem.url)
                                ? "text-primary"
                                : "text-muted-foreground hover:text-accent-foreground"
                            )}
                            onClick={() => navigate(subItem.url)}
                          >
                            <subItem.icon className="mr-2 h-4 w-4" />
                            {!isCollapsed && subItem.title}
                          </SidebarMenuItem>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </SidebarMenu>
          </div>

          {/* Section utilisateur */}
          <div className="border-t p-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-lg font-semibold",
                  user.role === 'Super Admin' || user.role === 'Admin' 
                    ? "bg-red-100 text-red-600" 
                    : user.role === 'Superviseur' 
                      ? "bg-primary/10 text-primary"
                      : "bg-gray-100 text-gray-600"
                )}>
                  {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                </div>
              </div>
              
              {!isCollapsed && (
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="text-sm font-medium truncate">{user.fullName}</p>
                    {user.role === 'Super Admin' && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-red-100 text-red-800">
                        Admin
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {user.email || `ID: ${user.id}`}
                  </p>
                </div>
              )}
              
              <Button 
                variant="ghost" 
                size="sm" 
                className={cn("h-8 w-8 p-0", isCollapsed ? "mx-auto" : "")}
                onClick={handleLogout}
                title="Déconnexion"
              >
                <LogOut className="h-4 w-4" />
                {!isCollapsed && <span className="ml-2 text-sm">Déconnexion</span>}
              </Button>
            </div>
            
            {!isCollapsed && user.lastLogin && (
              <div className="mt-2 text-xs text-muted-foreground flex items-center">
                <Clock className="h-3 w-3 mr-1" />
                Dernière connexion: {formatDateTime(user.lastLogin)}
              </div>
            )}
          </div>
        </SidebarContent>
      </Sidebar>
    </TooltipProvider>
  );
}