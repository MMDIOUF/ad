import { Toaster } from "@/components/ui/toaster";
import { useEffect, useState, lazy, Suspense } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, Outlet, useNavigate, Link } from "react-router-dom";
import NavigationHandler from "@/components/NavigationHandler";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { UserRole } from "@/types/auth";
import { Button } from "@/components/ui/button";
import { LogOut, User as UserIcon, Settings as SettingsIcon, HelpCircle, ChevronDown, UserCheck, BarChart2, MessageSquare, Calendar as CalendarIcon, ListChecks, FileText, FileBarChart2, Users as UsersIcon, UserCog, Lock, Sliders, ExternalLink, Bell, Sun, Moon, UserX, ClipboardCheck, MoreHorizontal, Menu } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/use-toast";
import DashboardWrapper from "@/components/DashboardWrapper";
import { ROLES } from "@/config/roles";
import { can, type FeatureKey } from "@/config/permissions";
import { DbNotification, countUnreadNotifications, listNotificationsForUser, markAllNotificationsRead, markNotificationRead } from "@/services/db/localDb";
import ErrorBoundary from "@/components/ErrorBoundary";
import { AnimatePresence, motion } from "framer-motion";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import ScrollLike from "@/components/ScrollLike";
import { ResponsiveLayout } from "@/components/ResponsiveLayout";

// Pages - Lazy loading pour performance
const Messages = lazy(() => import("@/pages/Messages"));
const Notifications = lazy(() => import("@/pages/Notifications"));
const Calendar = lazy(() => import("@/pages/Calendar"));
const TasksPage = lazy(() => import("@/pages/tasks/TasksPage"));
const DocumentsPage = lazy(() => import("@/pages/documents/DocumentsPage"));
const ReportsPage = lazy(() => import("@/pages/reports/ReportsPage"));
const Settings = lazy(() => import("@/pages/Settings"));
const UserSettings = lazy(() => import("./pages/UserSettings"));
const Help = lazy(() => import("./pages/Help"));
const UserProfile = lazy(() => import("./pages/user/UserProfile"));
const UserDashboard = lazy(() => import("./pages/user/UserDashboard"));
const Profile = lazy(() => import("@/pages/Profile"));
const ProjectsPage = lazy(() => import("@/pages/projects/ProjectsPage"));
const ProjectCreateWizard = lazy(() => import("@/pages/projects/ProjectCreateWizard"));
const ProjectDetail = lazy(() => import("@/pages/projects/ProjectDetail"));

// Tableaux de bord
const AdminDashboard = lazy(() => import("@/pages/admin/AdminDashboard"));
const SupervisorDashboard = lazy(() => import("@/pages/supervisor/SupervisorDashboard"));
const QCDashboard = lazy(() => import("@/pages/qc/QCDashboard"));
const RPDashboard = lazy(() => import("@/pages/rp/RPDashboard"));
const TADashboard = lazy(() => import("@/pages/ta/TADashboard"));
const CatiKobo = lazy(() => import("@/pages/ta/CatiKobo"));
const CatiIField = lazy(() => import("@/pages/ta/CatiIField"));

// Pages Mobile dédiées
const MobileHomePage = lazy(() => import("@/pages/mobile/MobileHomePage"));
const MobileTasksPage = lazy(() => import("@/pages/mobile/MobileTasksPage"));
const MobileMessagesPage = lazy(() => import("@/pages/mobile/MobileMessagesPage"));

// Pages d'administration
const Users = lazy(() => import("./pages/admin/Users"));
const Roles = lazy(() => import("./pages/admin/Roles"));
const Permissions = lazy(() => import("./pages/admin/Permissions"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminUsersPage = lazy(() => import("./pages/admin/AdminUsersPage"));
const RequestsPage = lazy(() => import("./pages/supervisor/RequestsPage"));
const TAList = lazy(() => import("./pages/supervisor/TAList"));
const ProjectTargetsPage = lazy(() => import("./pages/supervisor/ProjectTargetsPage"));
const WarningsCenter = lazy(() => import("./pages/admin/WarningsCenter"));
const EndOfDayWizard = lazy(() => import("./pages/admin/EndOfDayWizard"));
const InactivityMonitor = lazy(() => import("./pages/admin/InactivityMonitor"));

// Pages d'authentification
const Login = lazy(() => import("./pages/Login"));
const Unauthorized = lazy(() => import("./pages/Unauthorized"));
const NotFound = lazy(() => import("./pages/NotFound"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ContactAdmin = lazy(() => import("./pages/ContactAdmin"));


// Composant de mise en page avec la barre latérale
const AppLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const NavComp: React.FC = () => {
    const navigateReal = useNavigate();
    const [unreadCount, setUnreadCount] = useState<number>(0);
    const [isDark, setIsDark] = useState<boolean>(() => typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false);
    const [notifOpen, setNotifOpen] = useState(false);
    const [notifItems, setNotifItems] = useState<DbNotification[]>([]);
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const handleLogout = () => {
      try { logout(); } finally { navigateReal('/login'); }
    };
    const location = useLocation();
    const role = (user?.role || '') as string;
    const topNavItems = [
      { label: 'Accueil', shortLabel: 'Accueil', to: '/', icon: BarChart2, feature: 'nav.home', desc: 'Tableau de bord adapté à votre rôle' },
      // Admins: Messages; Others: Notifications
      { label: 'Messages', shortLabel: 'Msgs', to: '/messages', icon: MessageSquare, feature: 'nav.messages', desc: 'Messagerie interne (Admins)' },
      { label: 'Notifications', shortLabel: 'Notifs', to: '/notifications', icon: Bell, feature: 'nav.notifications', desc: 'Vos alertes et messages rapides' },
      { label: 'Calendrier', shortLabel: 'Agenda', to: '/calendar', icon: CalendarIcon, feature: 'nav.calendar', desc: 'Événements et réunions' },
      { label: 'Tâches', shortLabel: 'Tâches', to: '/tasks', icon: ListChecks, feature: 'nav.tasks', desc: 'Tâches assignées et suivi' },
      { label: 'Documents', shortLabel: 'Docs', to: '/documents', icon: FileText, feature: 'nav.documents', desc: 'Fichiers et ressources partagées' },
      { label: 'Rapports', shortLabel: 'Rapports', to: '/reports', icon: FileBarChart2, feature: 'nav.reports', desc: 'Rapports et analyses' },
      { label: 'Projets', shortLabel: 'Projets', to: '/projects', icon: FileBarChart2, feature: 'nav.projects', desc: 'Gestion des projets, imports et quotas' },
      // Nouveaux modules
      { label: 'Alertes', shortLabel: 'Alertes', to: '/admin/warnings', icon: Bell, feature: 'nav.alerts', desc: 'Centre d’alertes projets' },
      { label: 'Fin de journée', shortLabel: 'FinJ', to: '/admin/eod-wizard', icon: ListChecks, feature: 'nav.eod', desc: 'Assistant fin de journée (saisie masse)' },
      { label: 'Inactivité TA', shortLabel: 'Inact.', to: '/admin/inactivity', icon: UserX, feature: 'nav.inactivity', desc: 'Scanner et demandes de désactivation TA' },
      { label: 'Objectifs', shortLabel: 'Objectifs', to: '/supervisor/targets', icon: ClipboardCheck, feature: 'nav.targets', desc: 'Objectifs journaliers par projet' },
      // Lien externe Plateforme TA (très visible pour Téléopérateurs)
      { label: 'CATI-DIMENSION', shortLabel: 'DIM', href: 'http://mmprod.extranet.iext/SPSSMR/DimensionNet/Login/default.aspx?ReturnUrl=/SPSSMR/DimensionNet/default2.aspx?hash=111153765905&StopWinLogin=1', icon: ExternalLink, external: true, cta: true, feature: 'nav.cati_dimension', desc: 'Plateforme Dimension (ouvre un nouvel onglet)' },
      { label: 'CATI KOBO', shortLabel: 'KOBO', to: '/ta/cati-kobo', icon: ExternalLink, feature: 'nav.cati_kobo', desc: 'Portail Kobo pour CATI' },
      { label: 'CATI IFIELD', shortLabel: 'IFIELD', to: '/ta/cati-ifield', icon: ExternalLink, feature: 'nav.cati_ifield', desc: 'Portail iField pour CATI' },
      // Admin
      { label: 'Utilisateurs', shortLabel: 'Users', to: '/admin/user-management', icon: UsersIcon, feature: 'admin.users', desc: 'Gestion des utilisateurs' },
      { label: 'Rôles', shortLabel: 'Rôles', to: '/admin/roles', icon: UserCog, feature: 'admin.roles', desc: 'Gestion des rôles' },
      { label: 'Permissions', shortLabel: 'Droits', to: '/admin/permissions', icon: Lock, feature: 'admin.permissions', desc: 'Gestion des droits d’accès' },
      { label: 'Système', shortLabel: 'Système', to: '/admin/settings', icon: Sliders, feature: 'admin.settings', desc: 'Paramètres système' },
      // Superviseur
      { label: 'Demandes', shortLabel: 'Demandes', to: '/supervisor/requests', icon: UserCog, feature: 'supervisor.requests', desc: 'Demandes d’accès et validations' },
      { label: 'TA', shortLabel: 'TA', to: '/supervisor/ta', icon: UsersIcon, feature: 'supervisor.ta', desc: 'Gestion des TA et affectations' },
    ].filter(i => can(role as any, i.feature as any));
    const isActive = (path?: string) => !!path && (location.pathname === path || location.pathname.startsWith(path + '/'));

    // Dynamic primary items per role (Apple-like: most used first)
    const roleName = (user?.role || '') as string;
    const appNameByRole: Record<string, string> = {
      'Super Admin': 'Ipsos One Admin',
      'Admin': 'Ipsos One Admin',
      'Superviseur': 'Ipsos One Supervision',
      'Téléopérateur': 'Ipsos One Agent',
      'Chef de projet': 'Ipsos One Projets',
      'Quality Control': 'Ipsos One Qualité',
      'MSU': 'Ipsos One MSU',
      'Field': 'Ipsos One Terrain',
      'DP/Scripting': 'Ipsos One Data & Scripting',
    };
    const appName = appNameByRole[roleName] || 'Ipsos Workspace';
    const initials = (() => {
      const src = (user?.fullName || user?.email || 'U').trim();
      const parts = src.split(/\s+/);
      const chars = parts.length > 1 ? (parts[0][0] + parts[1][0]) : src.slice(0, 2);
      return chars.toUpperCase();
    })();
    const primaryLabels = (
      ['Super Admin','Admin'].includes(roleName)
        ? ['Accueil','Messages','Tâches','Projets']
        : (roleName === 'Superviseur' || roleName === 'Quality Control')
        ? ['Accueil','Tâches','Projets','TA']
        : roleName === 'Téléopérateur'
        ? ['CATI-DIMENSION','Accueil','Tâches','Projets']
        : ['Accueil','Tâches','Projets']
    );
    const primarySet = new Set(primaryLabels);
    const adminSet = new Set(['Utilisateurs','Rôles','Permissions','Système']);
    const primaryItems = topNavItems.filter(i => primarySet.has(i.label));
    const adminItems = topNavItems.filter(i => adminSet.has(i.label));
    const moreItems = topNavItems.filter(i => !primarySet.has(i.label) && !adminSet.has(i.label) && i.label !== 'Notifications');
    // Group less-used items for the "Plus" menu (Communication, Organisation, Référence, Statut)
    const groupComm = new Set(['Messages','Notifications']);
    const groupOrg = new Set(['Calendrier','Documents','Demandes','TA']);
    const groupRef = new Set(['Rapports','CATI-DIMENSION','CATI KOBO','CATI IFIELD']);
    const groupStat = new Set(['Alertes','Fin de journée','Inactivité TA']);
    const moreGroups = {
      communication: moreItems.filter(i => groupComm.has(i.label)),
      organisation: moreItems.filter(i => groupOrg.has(i.label)),
      reference: moreItems.filter(i => groupRef.has(i.label)),
      status: moreItems.filter(i => groupStat.has(i.label)),
    };
    const activeItem = topNavItems.find((item) => isActive(item.to));
    const inboxPath = can(role as any, 'nav.messages' as any) ? '/messages' : '/notifications';
    const mobileQuickItems = primaryItems.slice(0, 5);

    const openNavItem = (item: (typeof topNavItems)[number]) => {
      setMobileNavOpen(false);
      if (item.external) {
        window.open(item.href as string, '_blank', 'noopener,noreferrer');
        return;
      }
      if (item.to) navigateReal(item.to);
    };

    const computeUnread = () => {
      try {
        const uid = user?.id;
        if (!uid) { setUnreadCount(0); return; }
        const c = countUnreadNotifications(uid);
        setUnreadCount(c || 0);
      } catch { setUnreadCount(0); }
    };

    useEffect(() => { computeUnread(); }, [user?.id]);

    useEffect(() => {
      const onStorage = (e: StorageEvent) => {
        if (!user?.id) return;
        if (e.key && e.key !== 'app_local_db_v1') return;
        computeUnread();
      };
      window.addEventListener('storage', onStorage);
      const t = window.setInterval(computeUnread, 10000);
      return () => { window.removeEventListener('storage', onStorage); window.clearInterval(t); };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    // Mettre à jour le titre du document selon le rôle et la page active
    useEffect(() => {
      const active = topNavItems.find(i => isActive(i.to));
      const page = active?.label;
      document.title = page ? `${appName} — ${page} | Ipsos` : `${appName} | Ipsos`;
    }, [location.pathname, appName]);

    // Init theme from localStorage
    useEffect(() => {
      try {
        const stored = localStorage.getItem('theme');
        const dark = stored ? stored === 'dark' : document.documentElement.classList.contains('dark');
        document.documentElement.classList.toggle('dark', dark);
        setIsDark(dark);
      } catch {}
    }, []);

    const toggleTheme = () => {
      const next = !isDark;
      setIsDark(next);
      try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch {}
      document.documentElement.classList.toggle('dark', next);
    };

    const refreshNotifications = () => {
      try {
        const uid = user?.id;
        if (!uid) { setNotifItems([]); return; }
        const list = listNotificationsForUser(uid);
        setNotifItems(list);
      } catch { setNotifItems([]); }
    };

    useEffect(() => { refreshNotifications(); }, [user?.id]);

    useEffect(() => {
      const onStorage = (e: StorageEvent) => {
        if (e.key && e.key !== 'app_local_db_v1') return;
        refreshNotifications();
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    }, []);

    const handleInboxClick = () => {
      if (inboxPath === '/messages') {
        navigateReal('/messages');
        return;
      }
      refreshNotifications();
      setNotifOpen(true);
    };

    return (
      <header className="fixed top-0 left-0 right-0 z-40 bg-primary text-primary-foreground shadow-sm bg-gradient-to-b from-primary to-primary/90 backdrop-blur supports-[backdrop-filter]:bg-primary/85">
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-3 px-3 py-3 sm:px-4">
          <div className="flex items-center justify-between gap-3 md:hidden">
            <div className="flex min-w-0 items-center gap-2">
              <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-2xl border border-white/10 bg-white/10 px-3 text-white hover:bg-white/15 hover:text-white"
                    aria-label="Ouvrir le menu"
                  >
                    <Menu className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[min(92vw,24rem)] border-r border-white/10 bg-slate-950/95 p-0 text-white backdrop-blur-xl">
                  <div className="flex h-full flex-col">
                    <SheetHeader className="border-b border-white/10 px-5 py-5 text-left">
                      <SheetTitle className="text-white">{appName}</SheetTitle>
                      <SheetDescription className="text-white/60">
                        {user?.fullName || user?.email || 'Utilisateur'}
                      </SheetDescription>
                    </SheetHeader>
                    <div className="flex-1 space-y-6 overflow-y-auto px-4 py-4">
                      <div className="space-y-3">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/50">Acces rapide</div>
                        <div className="space-y-2">
                          {primaryItems.map((item) => (
                            <Button
                              key={`mobile-primary-${String(item.to || item.href)}-${item.label}`}
                              variant="ghost"
                              className={`h-auto w-full justify-start rounded-2xl border px-4 py-3 text-left text-white hover:bg-white/10 hover:text-white ${item.cta ? 'border-white/20 bg-white text-primary hover:bg-white/90 hover:text-primary' : isActive(item.to) ? 'border-white/20 bg-white/15' : 'border-white/10 bg-white/5'}`}
                              onClick={() => openNavItem(item)}
                            >
                              <span className="flex items-start gap-3">
                                {item.icon ? <item.icon className="mt-0.5 h-4 w-4 shrink-0" /> : null}
                                <span className="space-y-1">
                                  <span className="block text-sm font-semibold">{item.label}</span>
                                  <span className={`block text-xs ${item.cta ? 'text-primary/70' : 'text-white/60'}`}>{item.desc}</span>
                                </span>
                              </span>
                            </Button>
                          ))}
                        </div>
                      </div>

                      {moreItems.length > 0 && (
                        <div className="space-y-3">
                          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/50">Modules</div>
                          <div className="space-y-2">
                            {moreItems.map((item) => (
                              <Button
                                key={`mobile-more-${String(item.to || item.href)}-${item.label}`}
                                variant="ghost"
                                className={`h-auto w-full justify-start rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left text-white hover:bg-white/10 hover:text-white ${isActive(item.to) ? 'border-white/20 bg-white/15' : ''}`}
                                onClick={() => openNavItem(item)}
                              >
                                <span className="flex items-start gap-3">
                                  {item.icon ? <item.icon className="mt-0.5 h-4 w-4 shrink-0" /> : null}
                                  <span className="space-y-1">
                                    <span className="block text-sm font-semibold">{item.label}</span>
                                    <span className="block text-xs text-white/60">{item.desc}</span>
                                  </span>
                                </span>
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}

                      {adminItems.length > 0 && (
                        <div className="space-y-3">
                          <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/50">Administration</div>
                          <div className="space-y-2">
                            {adminItems.map((item) => (
                              <Button
                                key={`mobile-admin-${String(item.to || item.href)}-${item.label}`}
                                variant="ghost"
                                className={`h-auto w-full justify-start rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left text-white hover:bg-white/10 hover:text-white ${isActive(item.to) ? 'border-white/20 bg-white/15' : ''}`}
                                onClick={() => openNavItem(item)}
                              >
                                <span className="flex items-start gap-3">
                                  {item.icon ? <item.icon className="mt-0.5 h-4 w-4 shrink-0" /> : null}
                                  <span className="space-y-1">
                                    <span className="block text-sm font-semibold">{item.label}</span>
                                    <span className="block text-xs text-white/60">{item.desc}</span>
                                  </span>
                                </span>
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="border-t border-white/10 px-4 py-4">
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="ghost"
                          className="justify-start rounded-2xl border border-white/10 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                          onClick={() => { setMobileNavOpen(false); navigateReal('/profile'); }}
                        >
                          <UserIcon className="mr-2 h-4 w-4" />
                          Profil
                        </Button>
                        <Button
                          variant="ghost"
                          className="justify-start rounded-2xl border border-white/10 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                          onClick={() => { setMobileNavOpen(false); navigateReal('/settings'); }}
                        >
                          <SettingsIcon className="mr-2 h-4 w-4" />
                          Reglages
                        </Button>
                      </div>
                      <div className="mt-2 grid gap-2">
                        <Button
                          variant="ghost"
                          className="justify-start rounded-2xl border border-white/10 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                          onClick={toggleTheme}
                        >
                          {isDark ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
                          Theme {isDark ? 'clair' : 'sombre'}
                        </Button>
                        <Button
                          variant="ghost"
                          className="justify-start rounded-2xl border border-red-400/30 bg-red-500/10 text-red-100 hover:bg-red-500/20 hover:text-white"
                          onClick={handleLogout}
                        >
                          <LogOut className="mr-2 h-4 w-4" />
                          Deconnexion
                        </Button>
                      </div>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>

              <Link to="/" aria-label="Accueil" className="flex min-w-0 items-center gap-3">
                <img src="/image.png" alt="Ipsos" className="h-8 w-auto object-contain" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">{appName}</div>
                  <div className="truncate text-xs text-white/70">{activeItem?.label || 'Espace de travail'}</div>
                </div>
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                title={inboxPath === '/messages' ? 'Messages' : 'Notifications'}
                aria-label={inboxPath === '/messages' ? 'Messages' : 'Notifications'}
                className="relative rounded-2xl border border-white/10 bg-white/10 px-3 text-white hover:bg-white/15 hover:text-white"
                onClick={handleInboxClick}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <>
                    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500/60 animate-ping" />
                    <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  </>
                )}
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/10 pl-1.5 pr-2 text-white transition-colors duration-200 hover:bg-white/15 focus-visible:ring-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-primary">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src="" alt={user?.fullName || user?.email || 'Utilisateur'} />
                      <AvatarFallback className="bg-white/20 text-white text-xs">{initials}</AvatarFallback>
                    </Avatar>
                    <ChevronDown className="h-4 w-4 text-white/80" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-2xl">
                  <div className="px-2 py-1.5 text-xs text-muted-foreground">Bonjour,</div>
                  <div className="px-2 pb-2 text-sm font-medium truncate">{user?.fullName || user?.email || 'Utilisateur'}</div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigateReal('/profile')}>
                    <UserIcon className="h-4 w-4 mr-2" /> Profil
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigateReal('/help')}>
                    <HelpCircle className="h-4 w-4 mr-2" /> Aide
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={toggleTheme}>
                    {isDark ? <Sun className="h-4 w-4 mr-2" /> : <Moon className="h-4 w-4 mr-2" />} Theme {isDark ? 'clair' : 'sombre'}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                    <LogOut className="h-4 w-4 mr-2" /> Deconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {mobileQuickItems.length > 0 && (
            <div className="md:hidden">
              <div className="flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-hidden">
                {mobileQuickItems.map((item) => (
                  item.external ? (
                    <a
                      key={`mobile-chip-${String(item.href)}-${item.label}`}
                      href={item.href as string}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-medium ${item.cta ? 'border-white/20 bg-white text-primary' : 'border-white/10 bg-white/10 text-white'}`}
                    >
                      {item.icon ? <item.icon className="h-4 w-4" /> : null}
                      <span>{item.shortLabel || item.label}</span>
                    </a>
                  ) : (
                    <button
                      key={`mobile-chip-${String(item.to)}-${item.label}`}
                      type="button"
                      onClick={() => openNavItem(item)}
                      className={`flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-medium ${isActive(item.to) ? 'border-white/20 bg-white/20 text-white' : 'border-white/10 bg-white/10 text-white'}`}
                    >
                      {item.icon ? <item.icon className="h-4 w-4" /> : null}
                      <span>{item.shortLabel || item.label}</span>
                    </button>
                  )
                ))}
              </div>
            </div>
          )}

        <nav className="hidden flex-1 min-w-0 items-center gap-1 sm:gap-1.5 md:gap-2 lg:gap-3 flex-wrap pr-2 overflow-hidden scrollbar-hidden md:flex">
          <Link to="/" aria-label="Accueil" className="flex items-center gap-2 pr-3 border-r border-white/20 hidden sm:flex">
            <img src="/image.png" alt="Ipsos" className="h-10 md:h-12 w-auto object-contain" />
          </Link>
          <span className="hidden pl-3 pr-2 text-sm xl:text-base font-semibold tracking-wide text-white/90 select-none">{appName}</span>
          <TooltipProvider delayDuration={200}>
            {primaryItems.map(item => (
              <Tooltip key={`nav-primary-${String(item.to || item.href)}-${item.label}`}>
                <TooltipTrigger asChild>
                  {item.external ? (
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      className={`relative rounded-full px-2 md:px-2.5 xl:px-3.5 py-1 md:py-1.5 xl:py-2 text-[11px] md:text-[12px] xl:text-[13px] transition-colors duration-200 focus-visible:ring-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-primary ${item.cta ? 'bg-white text-primary font-semibold shadow-sm hover:bg-white/90' : 'text-white/90 hover:bg-white/10 hover:text-white'}`}
                    >
                      <a href={item.href as string} target="_blank" rel="noopener noreferrer" aria-label={item.label} className="flex items-center gap-1.5">
                        {item.icon ? <item.icon className="h-4 w-4" /> : null}
                        <span className="leading-none">{item.shortLabel || item.label}</span>
                      </a>
                    </Button>
                  ) : (
                    <Link to={item.to} aria-current={isActive(item.to) ? 'page' : undefined} aria-label={item.label}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className={`relative rounded-full px-2.5 md:px-3 xl:px-3.5 py-1 md:py-1.5 xl:py-2 text-[11px] md:text-[12px] xl:text-[13px] transition-colors duration-200 focus-visible:ring-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-primary ${isActive(item.to) ? 'bg-white/20 text-white after:content-["\""] after:absolute after:bottom-0 after:left-3 after:right-3 after:h-0.5 after:bg-white/70' : 'text-white/90 hover:bg-white/10 hover:text-white'}`}
                      >
                        <span className="flex items-center gap-1.5">
                          {item.icon ? <item.icon className="h-4 w-4" /> : null}
                          <span className="leading-none">{item.shortLabel || item.label}</span>
                        </span>
                      </Button>
                    </Link>
                  )}
                </TooltipTrigger>
                <TooltipContent side="bottom" align="start">
                  <div className="text-xs">
                    <div className="font-medium">{item.label}</div>
                    <div className="text-[11px] text-muted-foreground">{item.desc}</div>
                  </div>
                </TooltipContent>
              </Tooltip>
            ))}
          </TooltipProvider>
          <div className="hidden sm:block w-px h-6 bg-white/20 mx-2" />
          {(['Super Admin','Admin'] as const).includes((user?.role || '') as any) && adminItems.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" title="Administration" aria-label="Administration" className="rounded-full px-2 md:px-3 xl:px-4 py-1 md:py-1.5 xl:py-2 text-[12px] md:text-[13px] xl:text-[14px] text-white/90 hover:bg-white/10 hover:text-white transition-colors duration-200 focus-visible:ring-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-primary">
                  <Sliders className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-[14rem] rounded-xl shadow-md">
                {adminItems.map(item => (
                  <DropdownMenuItem key={`nav-admin-${String(item.to)}-${item.label}`} onClick={() => navigateReal(item.to)} title={item.desc}>
                    {item.icon ? <item.icon className="h-4 w-4 mr-2" /> : null}
                    {item.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {/* Plus menu */}
          {moreItems.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" title="Plus" aria-label="Plus" className="rounded-full px-2 md:px-3 xl:px-4 py-1 md:py-1.5 xl:py-2 text-[12px] md:text-[13px] xl:text-[14px] text-white/90 hover:bg-white/10 hover:text-white transition-colors duration-200 focus-visible:ring-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-primary">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-[18rem] rounded-xl shadow-md">
                {moreGroups.communication.length > 0 && (
                  <>
                    <div className="px-3 py-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">Communication</div>
                    {moreGroups.communication.map(item => (
                      <DropdownMenuItem key={`more-comm-${String(item.to || item.href)}-${item.label}`} onClick={() => item.external ? window.open(item.href as string, '_blank') : navigateReal(item.to)}>
                        {item.icon ? <item.icon className="h-4 w-4 mr-2" /> : null}
                        {item.label}
                      </DropdownMenuItem>
                    ))}
                    {(moreGroups.organisation.length + moreGroups.reference.length + moreGroups.status.length) > 0 && <DropdownMenuSeparator />}
                  </>
                )}
                {moreGroups.organisation.length > 0 && (
                  <>
                    <div className="px-3 py-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">Organisation</div>
                    {moreGroups.organisation.map(item => (
                      <DropdownMenuItem key={`more-org-${String(item.to || item.href)}-${item.label}`} onClick={() => item.external ? window.open(item.href as string, '_blank') : navigateReal(item.to)}>
                        {item.icon ? <item.icon className="h-4 w-4 mr-2" /> : null}
                        {item.label}
                      </DropdownMenuItem>
                    ))}
                    {(moreGroups.reference.length + moreGroups.status.length) > 0 && <DropdownMenuSeparator />}
                  </>
                )}
                {moreGroups.reference.length > 0 && (
                  <>
                    <div className="px-3 py-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">Référence</div>
                    {moreGroups.reference.map(item => (
                      <DropdownMenuItem key={`more-ref-${String(item.to || item.href)}-${item.label}`} onClick={() => item.external ? window.open(item.href as string, '_blank') : navigateReal(item.to)}>
                        {item.icon ? <item.icon className="h-4 w-4 mr-2" /> : null}
                        {item.label}
                      </DropdownMenuItem>
                    ))}
                    {moreGroups.status.length > 0 && <DropdownMenuSeparator />}
                  </>
                )}
                {moreGroups.status.length > 0 && (
                  <>
                    <div className="px-3 py-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">Statut / Alertes</div>
                    {moreGroups.status.map(item => (
                      <DropdownMenuItem key={`more-stat-${String(item.to || item.href)}-${item.label}`} onClick={() => item.external ? window.open(item.href as string, '_blank') : navigateReal(item.to)}>
                        {item.icon ? <item.icon className="h-4 w-4 mr-2" /> : null}
                        {item.label}
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {/* Notifications bell */}
          <Button
            variant="ghost"
            size="sm"
            title={inboxPath === '/messages' ? 'Messages' : 'Notifications'}
            aria-label={inboxPath === '/messages' ? 'Messages' : 'Notifications'}
            className="relative rounded-full px-2 py-1 text-white/90 hover:bg-white/10 hover:text-white"
            onClick={handleInboxClick}
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <>
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500/60 animate-ping" />
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              </>
            )}
          </Button>

        </nav>

        {/* Notifications Dialog for non-admin */}
        <Dialog open={notifOpen} onOpenChange={setNotifOpen}>
          <DialogContent className="max-w-[calc(100vw-1rem)] rounded-[1.75rem] animate-slide-up sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Notifications</DialogTitle>
              <DialogDescription>
                Dernières notifications et messages reçus.
              </DialogDescription>
            </DialogHeader>
            <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Button variant="outline" size="sm" onClick={refreshNotifications}>Rafraîchir</Button>
              <Button size="sm" onClick={() => { if (user?.id) { markAllNotificationsRead(user.id); refreshNotifications(); computeUnread(); } }} disabled={notifItems.every(n => n.read)}>Tout marquer comme lu</Button>
            </div>
            <div className="space-y-3 max-h-[60vh] overflow-auto">
              {notifItems.length === 0 && (
                <div className="text-sm text-muted-foreground text-center py-6">Aucune notification</div>
              )}
              {notifItems.map(n => (
                <div key={n.id} className={`rounded-xl border p-3 shadow-sm ${n.read ? 'opacity-70' : 'bg-amber-50/50'} animate-fade-in`}>
                  <div className="flex items-start gap-3">
                    <span className={`h-2 w-2 rounded-full mt-2 ${n.read ? 'bg-muted-foreground/40' : 'bg-amber-500 animate-pulse'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-medium truncate">{n.title}</div>
                        <Button variant="ghost" size="sm" onClick={() => { markNotificationRead(n.id); refreshNotifications(); computeUnread(); }} disabled={n.read}>Lu</Button>
                      </div>
                      <div className="text-sm text-foreground/90 whitespace-pre-wrap break-words mt-1">{n.content}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setNotifOpen(false)}>Fermer</Button>
              <Button onClick={() => navigateReal('/notifications')}>Ouvrir la page</Button>
            </div>
          </DialogContent>
        </Dialog>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="hidden items-center gap-2 pl-1 pr-2 text-white transition-colors duration-200 focus-visible:ring-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-primary md:flex">
              <Avatar className="h-8 w-8">
                <AvatarImage src="" alt={user?.fullName || user?.email || 'Utilisateur'} />
                <AvatarFallback className="bg-white/20 text-white text-xs">{initials}</AvatarFallback>
              </Avatar>
              <ChevronDown className="h-4 w-4 text-white/80" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <div className="px-2 py-1.5 text-xs text-muted-foreground">Bonjour,</div>
            <div className="px-2 pb-2 text-sm font-medium truncate">{user?.fullName || user?.email || 'Utilisateur'}</div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigateReal('/profile')}>
              <UserIcon className="h-4 w-4 mr-2" /> Profil
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigateReal('/help')}>
              <HelpCircle className="h-4 w-4 mr-2" /> Aide
            </DropdownMenuItem>
            <DropdownMenuItem onClick={toggleTheme}>
              {isDark ? <Sun className="h-4 w-4 mr-2" /> : <Moon className="h-4 w-4 mr-2" />} Thème {isDark ? 'clair' : 'sombre'}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-600">
              <LogOut className="h-4 w-4 mr-2" /> Déconnexion
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </header>
    );
  };

  return (
    <ResponsiveLayout>
      <div className="flex min-h-screen bg-background overflow-x-hidden">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 bg-white text-black rounded px-3 py-1 z-50">Passer au contenu</a>
        <div className="flex-1 flex flex-col">
          <NavComp />
          <main id="main-content" className="flex-1 min-w-0 w-full max-w-screen-2xl mx-auto px-3 pb-6 pt-28 sm:px-4 sm:pb-8 md:px-6 md:pt-24">
            <Suspense fallback={
              <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
              </div>
            }>
              <AnimatePresence mode="wait">
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                >
                  <Outlet />
                </motion.div>
              </AnimatePresence>
            </Suspense>
          </main>
        </div>
        <ScrollLike />
      </div>
    </ResponsiveLayout>
  );
};

// Composant pour protéger les routes
const ProtectedRoute = ({ 
  roles, 
  feature,
  children 
}: { 
  roles: UserRole[], 
  feature?: FeatureKey,
  children: JSX.Element | (({ user }: { user: any }) => JSX.Element)
}) => {
  const { isAuthenticated, user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div>Chargement...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const userRole = user?.role as UserRole;
  if (roles.length > 0 && !roles.includes(userRole)) {
    return <Navigate to="/unauthorized" state={{ from: location }} replace />;
  }

  if (feature && !can(userRole, feature)) {
    return <Navigate to="/unauthorized" state={{ from: location }} replace />;
  }

  // Si children est une fonction, l'appeler avec user comme argument
  if (typeof children === 'function') {
    return children({ user });
  }

  // Sinon, retourner directement les enfants
  return children;
};

const queryClient = new QueryClient();

// Rôles importés depuis la configuration

// Main App Router
const AppRouter = () => {
  const { isAuthenticated, user, isLoading } = useAuth();
  const location = useLocation();

  // Utiliser la fonction getDashboardPath du contexte d'authentification
  const { getDashboardPath: getAuthDashboardPath } = useAuth();
  
  // Fonction pour obtenir le chemin de redirection en fonction du rôle
  // Cette fonction ne sera utilisée que pour la redirection après connexion
  const getDashboardPath = () => {
    if (!isAuthenticated || !user) return '/login';
    // Utiliser seulement la racine qui va gérer la redirection spécifique selon le rôle
    return '/';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    }>
      <Routes>
      {/* Routes publiques */}
      <Route path="/login" element={
        !isAuthenticated ? <Login /> : <Navigate to={getDashboardPath()} state={{ from: location }} replace />
      } />
      <Route path="/forgot-password" element={
        !isAuthenticated ? <ForgotPassword /> : <Navigate to={getDashboardPath()} state={{ from: location }} replace />
      } />
      <Route path="/contact-admin" element={
        !isAuthenticated ? <ContactAdmin /> : <Navigate to={getDashboardPath()} state={{ from: location }} replace />
      } />
      
      <Route path="/unauthorized" element={<Unauthorized />} />
      
      {/* Routes protégées avec mise en page */}
      <Route element={
        <ProtectedRoute roles={ROLES.ALL}>
          <AppLayout />
        </ProtectedRoute>
      }>
        {/* Redirection vers le tableau de bord approprié pour tous les utilisateurs connectés */}
        <Route path="/" element={
          <ProtectedRoute roles={ROLES.ALL}>
            {({user}) => {
              const role = user?.role as UserRole;
              if (ROLES.ADMIN.includes(role)) {
                return <AdminDashboard />;
              } else if (role === 'Quality Control') {
                return <QCDashboard />;
              } else if (role === 'Superviseur') {
                return <SupervisorDashboard />;
              } else if (ROLES.TELEOPERATOR.includes(role)) {
                return <TADashboard />;
              } else if (role === 'Chef de projet') {
                return <RPDashboard />;
              } else {
                return <UserDashboard />;
              }
            }}
          </ProtectedRoute>
        } />

        {/* Tableau de bord Admin - pour Super Admin et Admin */}
        <Route path="/admin/dashboard" element={
          <ProtectedRoute roles={ROLES.ADMIN}>
            <AdminDashboard />
          </ProtectedRoute>
        } />

        {/* Tableau de bord Superviseur */}
        <Route path="/supervisor/dashboard" element={
          <ProtectedRoute roles={ROLES.SUPERVISOR}>
            <SupervisorDashboard />
          </ProtectedRoute>
        } />

        {/* Tableau de bord Quality Control */}
        <Route path="/qc/dashboard" element={
          <ProtectedRoute roles={ROLES.QUALITY_CONTROL}>
            <QCDashboard />
          </ProtectedRoute>
        } />

        {/* Tableau de bord Responsable de Projet */}
        <Route path="/rp/dashboard" element={
          <ProtectedRoute roles={ROLES.CHEF_PROJET}>
            <RPDashboard />
          </ProtectedRoute>
        } />

        {/* Tableau de bord Téléopérateurs */}
        <Route path="/ta/dashboard" element={
          <ProtectedRoute roles={ROLES.TELEOPERATOR}>
            <TADashboard />
          </ProtectedRoute>
        } />

        {/* Portails CATI pour Téléopérateurs */}
        <Route path="/ta/cati-kobo" element={
          <ProtectedRoute roles={ROLES.TELEOPERATOR} feature={'nav.cati_kobo'}>
            <CatiKobo />
          </ProtectedRoute>
        } />
        <Route path="/ta/cati-ifield" element={
          <ProtectedRoute roles={ROLES.TELEOPERATOR} feature={'nav.cati_ifield'}>
            <CatiIField />
          </ProtectedRoute>
        } />

        {/* Tableau de bord Utilisateur (Chef de projet, QC, etc.) */}
        <Route path="/user/dashboard" element={
          <ProtectedRoute roles={ROLES.STANDARD}>
            <UserDashboard />
          </ProtectedRoute>
        } />

        {/* Profil utilisateur */}
        <Route path="/profile" element={
          <ProtectedRoute roles={ROLES.ALL}>
            <Profile />
          </ProtectedRoute>
        } />

        {/* Messagerie (Admins only) */}
        <Route path="/messages" element={
          <ProtectedRoute roles={ROLES.ADMIN} feature={'nav.messages'}>
            <Messages />
          </ProtectedRoute>
        } />

        {/* Notifications (Superviseur, Téléopérateur, Standard) */}
        <Route path="/notifications" element={
          <ProtectedRoute roles={[...ROLES.SUPERVISOR, ...ROLES.STANDARD, ...ROLES.TELEOPERATOR]} feature={'nav.notifications'}>
            <Notifications />
          </ProtectedRoute>
        } />

        {/* Calendrier - uniquement pour Super Admin et Admin (pas de superviseur) */}
        <Route path="/calendar" element={
          <ProtectedRoute roles={ROLES.ADMIN} feature={'nav.calendar'}>
            <Calendar />
          </ProtectedRoute>
        } />

        {/* Tâches */}
        <Route path="/tasks" element={
          <ProtectedRoute roles={ROLES.ALL} feature={'nav.tasks'}>
            <TasksPage />
          </ProtectedRoute>
        } />

        {/* Profil utilisateur personnalisé - pour utilisateurs standards */}
        <Route path="/user/profile" element={
          <ProtectedRoute roles={['Téléopérateur', 'Quality Control', 'Chef de projet']}>
            <UserProfile />
          </ProtectedRoute>
        } />

        {/* Documents */}
        <Route path="/documents" element={
          <ProtectedRoute roles={ROLES.ALL} feature={'nav.documents'}>
            <DocumentsPage />
          </ProtectedRoute>
        } />

        {/* Rapports - pour Super Admin, Admin, Superviseur, QC et RP */}
        <Route path="/reports" element={
          <ProtectedRoute roles={[...ROLES.ADMIN, ...ROLES.SUPERVISOR, ...ROLES.QUALITY_CONTROL, ...ROLES.CHEF_PROJET]} feature={'nav.reports'}>
            <ReportsPage />
          </ProtectedRoute>
        } />

        {/* Projets - Admin, Chef de projet, Superviseur, QC et utilisateurs standards (création/import autorisés) */}
        <Route path="/projects" element={
          <ProtectedRoute roles={[...ROLES.ADMIN, ...ROLES.CHEF_PROJET, ...ROLES.SUPERVISOR, ...ROLES.QUALITY_CONTROL, 'Téléopérateur','MSU','Field','DP/Scripting']} feature={'nav.projects'}>
            <ProjectsPage />
          </ProtectedRoute>
        } />
        <Route path="/projects/new" element={
          <ProtectedRoute roles={[...ROLES.ADMIN, ...ROLES.SUPERVISOR, ...ROLES.CHEF_PROJET, ...ROLES.QUALITY_CONTROL]} feature={'nav.projects'}>
            <ProjectCreateWizard />
          </ProtectedRoute>
        } />
        <Route path="/projects/:id" element={
          <ProtectedRoute roles={[...ROLES.ADMIN, ...ROLES.CHEF_PROJET, ...ROLES.SUPERVISOR, ...ROLES.QUALITY_CONTROL, 'Téléopérateur','MSU','Field','DP/Scripting']} feature={'nav.projects'}>
            <ProjectDetail />
          </ProtectedRoute>
        } />

        {/* Profil */}
        {/* Paramètres - version différente selon le rôle */}
        <Route path="/settings" element={
          <ProtectedRoute roles={ROLES.ALL}>
            {({user}) => {
              // Afficher la version complète pour les Super Admins, Admins et superviseurs
              if ([...ROLES.ADMIN, ...ROLES.SUPERVISOR].includes(user?.role as UserRole)) {
                return <Settings />;
              }
              // Version simplifiée pour les autres utilisateurs
              return <UserSettings />;
            }}
          </ProtectedRoute>
        } />

        {/* Aide - pour Super Admin, Admin et superviseur */}
        <Route path="/help" element={
          <ProtectedRoute roles={[...ROLES.ADMIN, ...ROLES.SUPERVISOR]}>
            <Help />
          </ProtectedRoute>
        } />
        
        {/* Route de secours pour les pages non trouvées */}
        <Route path="*" element={
          <ProtectedRoute roles={ROLES.ALL}>
            <NotFound />
          </ProtectedRoute>
        } />

        {/* Administration - pour Super Admin et Admin */}
        <Route path="/admin" element={
          <ProtectedRoute roles={ROLES.ADMIN}>
            <AdminDashboard />
          </ProtectedRoute>
        } />

        {/* Centre d'alertes (Admin) */}
        <Route path="/admin/warnings" element={
          <ProtectedRoute roles={ROLES.ADMIN} feature={'nav.alerts'}>
            <WarningsCenter />
          </ProtectedRoute>
        } />

        {/* Assistant fin de journée (Admin) */}
        <Route path="/admin/eod-wizard" element={
          <ProtectedRoute roles={ROLES.ADMIN} feature={'nav.eod'}>
            <EndOfDayWizard />
          </ProtectedRoute>
        } />

        {/* Inactivité TA (Admin) */}
        <Route path="/admin/inactivity" element={
          <ProtectedRoute roles={ROLES.ADMIN} feature={'nav.inactivity'}>
            <InactivityMonitor />
          </ProtectedRoute>
        } />

        {/* Routes admin séparées pour éviter les ouvertures automatiques */}
        <Route path="/admin/users" element={
          <ProtectedRoute roles={ROLES.ADMIN} feature={'admin.users'}>
            <Users />
          </ProtectedRoute>
        } />
        <Route path="/admin/roles" element={
          <ProtectedRoute roles={ROLES.ADMIN} feature={'admin.roles'}>
            <Roles />
          </ProtectedRoute>
        } />
        <Route path="/admin/permissions" element={
          <ProtectedRoute roles={ROLES.ADMIN} feature={'admin.permissions'}>
            <Permissions />
          </ProtectedRoute>
        } />
        <Route path="/admin/settings" element={
          <ProtectedRoute roles={ROLES.ADMIN} feature={'admin.settings'}>
            <AdminSettings />
          </ProtectedRoute>
        } />

        {/* Gestion des utilisateurs (page spécifique) */}
        <Route path="/admin/user-management" element={
          <ProtectedRoute roles={ROLES.ADMIN} feature={'admin.users'}>
            <AdminUsersPage />
          </ProtectedRoute>
        } />
        
        {/* Demandes de création d'utilisateurs (Superviseur, QC, RP) */}
        <Route path="/supervisor/requests" element={
          <ProtectedRoute roles={[...ROLES.SUPERVISOR, ...ROLES.QUALITY_CONTROL, ...ROLES.CHEF_PROJET]} feature={'supervisor.requests'}>
            <RequestsPage />
          </ProtectedRoute>
        } />

        {/* Gestion des TA (Superviseur, QC, RP) */}
        <Route path="/supervisor/ta" element={
          <ProtectedRoute roles={[...ROLES.SUPERVISOR, ...ROLES.QUALITY_CONTROL, ...ROLES.CHEF_PROJET]} feature={'supervisor.ta'}>
            <ErrorBoundary>
              <TAList />
            </ErrorBoundary>
          </ProtectedRoute>
        } />

        {/* Objectifs journaliers par projet (Superviseur, QC, RP) */}
        <Route path="/supervisor/targets" element={
          <ProtectedRoute roles={[...ROLES.SUPERVISOR, ...ROLES.QUALITY_CONTROL, ...ROLES.CHEF_PROJET]} feature={'nav.targets'}>
            <ProjectTargetsPage />
          </ProtectedRoute>
        } />

        {/* Index route removed to avoid self-redirect loop */}

      </Route>
      
      {/* 404 - Page non trouvée (hors des routes protégées) */}
      <Route path="404" element={<NotFound />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  );
};

// Main App Component (toasters are rendered in main.tsx)
const App = () => (
  <>
    <AppRouter />
  </>
);

// Ajout du composant NavigationHandler dans l'AuthProvider pour intercepter les événements de navigation
const AppWithNavigationHandler = () => (
  <>
    <NavigationHandler />
    <App />
  </>
);

export default AppWithNavigationHandler;
