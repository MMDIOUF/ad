import { useEffect, useState, lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation, Outlet, useNavigate, Link } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { SpotlightSearch } from "@/components/SpotlightSearch";
import { PageTransition } from "@/components/PageTransition";
import NavigationHandler from "@/components/NavigationHandler";
import { useAuth } from "@/contexts/AuthContext";
import { UserRole } from "@/types/auth";
import { Button } from "@/components/ui/button";
import { LogOut, User as UserIcon, Settings as SettingsIcon, HelpCircle, ChevronDown, BarChart2, Calendar as CalendarIcon, ListChecks, FileBarChart2, Sliders, Sun, Moon, MoreHorizontal, Menu } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ROLES } from "@/config/roles";
import { can, type FeatureKey } from "@/config/permissions";
import { DbNotification, countUnreadNotifications, listNotificationsForUser } from "@/services/db/localDb";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import ScrollLike from "@/components/ScrollLike";
import { ScalesMark } from "@/components/institutional";
import { ThemeToggle } from "@/components/ThemeToggle";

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
const CoreHome = lazy(() => import("@/pages/CoreHome"));
const Analytics = lazy(() => import("@/pages/Analytics"));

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
const UserManagement = lazy(() => import("./pages/admin/UserManagement"));

// Pages d'authentification
const Login = lazy(() => import("./pages/Login"));
const Unauthorized = lazy(() => import("./pages/Unauthorized"));
const NotFound = lazy(() => import("./pages/NotFound"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ContactAdmin = lazy(() => import("./pages/ContactAdmin"));


// Composant de navigation principal
const NavComp: React.FC = () => {
  const { user, logout } = useAuth();
  const navigateReal = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isDark, setIsDark] = useState<boolean>(() => typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false);
  const [notifItems, setNotifItems] = useState<DbNotification[]>([]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const handleLogout = () => {
    try { logout(); } finally { navigateReal('/login'); }
  };
  const role = (user?.role || '') as string;
  const topNavItems = [
      { label: 'Accueil', shortLabel: 'Accueil', to: '/', icon: BarChart2, feature: 'nav.home', desc: 'Tableau de bord adapté à votre rôle' },
      { label: 'Calendrier', shortLabel: 'Agenda', to: '/calendar', icon: CalendarIcon, feature: 'nav.calendar', desc: 'Événements et réunions' },
      { label: 'Tâches', shortLabel: 'Tâches', to: '/tasks', icon: ListChecks, feature: 'nav.tasks', desc: 'Tâches assignées et suivi' },
      { label: 'Projets', shortLabel: 'Projets', to: '/projects', icon: FileBarChart2, feature: 'nav.projects', desc: 'Gestion des projets et documents' },
    ]
      .filter(i => can(role as any, i.feature as any))
      .filter(i => ['Accueil', 'Calendrier', 'Tâches', 'Projets'].includes(i.label));
    const isActive = (path?: string) => !!path && (location.pathname === path || location.pathname.startsWith(path + '/'));

    // Dynamic primary items per role (Apple-like: most used first)
    const roleName = (user?.role || '') as string;
    const appNameByRole: Record<string, string> = {
      'Super Admin': 'Pointage MJ',
      'Admin': 'Pointage MJ',
      'Superviseur': 'Pointage MJ',
      'Téléopérateur': 'Pointage MJ',
      'Chef de projet': 'Pointage MJ',
      'Quality Control': 'Pointage MJ',
      'MSU': 'Pointage MJ',
      'Field': 'Pointage MJ',
      'DP/Scripting': 'Pointage MJ',
    };
    const appName = appNameByRole[roleName] || 'Pointage MJ';
    const initials = (() => {
      const src = (user?.fullName || user?.email || 'U').trim();
      const parts = src.split(/\s+/);
      const chars = parts.length > 1 ? (parts[0][0] + parts[1][0]) : src.slice(0, 2);
      return chars.toUpperCase();
    })();
    const primaryLabels = ['Accueil', 'Calendrier', 'Tâches', 'Projets'];
    const primarySet = new Set(primaryLabels);
    const adminSet = new Set(['Utilisateurs','Rôles','Permissions','Système']);
    const primaryItems = topNavItems.filter(i => primarySet.has(i.label));
    const adminItems = topNavItems.filter(i => adminSet.has(i.label));
    const moreItems = topNavItems.filter(i => !primarySet.has(i.label) && !adminSet.has(i.label) && i.label !== 'Notifications');
    // Group less-used items for the "Plus" menu (Communication, Organisation, Référence, Statut)
    const groupComm = new Set(['Messages','Notifications']);
    const groupOrg = new Set(['Calendrier','Documents','Demandes','TA']);
    const groupRef = new Set(['Rapports','CATI-DIMENSION','CATI KOBO','CATI IFIELD']);
    const groupStat = new Set(['Alertes','Fin de journée','Inactivité (agents)']);
    const moreGroups = {
      communication: moreItems.filter(i => groupComm.has(i.label)),
      organisation: moreItems.filter(i => groupOrg.has(i.label)),
      reference: moreItems.filter(i => groupRef.has(i.label)),
      status: moreItems.filter(i => groupStat.has(i.label)),
    };
    const activeItem = topNavItems.find((item) => isActive(item.to));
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
      document.title = page ? `${appName} — ${page} | DGAP` : `${appName} | DGAP`;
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

    return (
      <header className="fixed top-0 left-0 right-0 z-40 bg-primary text-primary-foreground shadow-sm bg-gradient-to-b from-primary to-primary/90 backdrop-blur supports-[backdrop-filter]:bg-primary/85">
        <div className="mx-auto flex w-full max-w-screen-2xl items-center gap-3 px-3 py-2 sm:px-4">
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
                          Réglages
                        </Button>
                      </div>
                      <div className="mt-2 grid gap-2">
                        <Button
                          variant="ghost"
                          className="justify-start rounded-2xl border border-white/10 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                          onClick={toggleTheme}
                        >
                          {isDark ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
                          Thème {isDark ? 'clair' : 'sombre'}
                        </Button>
                        <Button
                          variant="ghost"
                          className="justify-start rounded-2xl border border-red-400/30 bg-red-500/10 text-red-100 hover:bg-red-500/20 hover:text-white"
                          onClick={handleLogout}
                        >
                          <LogOut className="mr-2 h-4 w-4" />
                          Déconnexion
                        </Button>
                      </div>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>

              <Link to="/" aria-label="Accueil" className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
                  <ScalesMark className="h-4 w-4 text-white" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">{appName}</div>
                  <div className="truncate text-xs text-white/70">{activeItem?.label || 'Espace de travail'}</div>
                </div>
              </Link>
            </div>

            <div className="flex items-center gap-2">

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
                    {isDark ? <Sun className="h-4 w-4 mr-2" /> : <Moon className="h-4 w-4 mr-2" />} Thème {isDark ? 'clair' : 'sombre'}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                    <LogOut className="h-4 w-4 mr-2" /> Déconnexion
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

        <nav className="hidden flex-1 min-w-0 items-center gap-1 sm:gap-1.5 md:gap-2 lg:gap-3 pr-2 overflow-hidden scrollbar-hidden md:flex whitespace-nowrap">
          <Link to="/" aria-label="Accueil" className="hidden items-center gap-2 border-r border-white/20 pr-3 sm:flex">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
              <ScalesMark className="h-5 w-5 text-white" />
            </span>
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
        </nav>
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

// Composant de mise en page avec la barre latérale
const AppLayout = () => {
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-background overflow-x-hidden">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 bg-white text-black rounded px-3 py-1 z-50">Passer au contenu</a>
      <div className="flex-1 flex flex-col">
        <NavComp />
        <main id="main-content" className="flex-1 min-w-0 w-full max-w-screen-2xl mx-auto px-3 pb-6 pt-28 sm:px-4 sm:pb-8 md:px-6 md:pt-24">
          <Suspense
            fallback={
              <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
              </div>
            }
          >
            <AnimatePresence mode="wait" initial={false}>
              <PageTransition key={location.pathname}>
                <Outlet />
              </PageTransition>
            </AnimatePresence>
          </Suspense>
        </main>
      </div>
      <ScrollLike />
    </div>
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

// Rôles importés depuis la configuration

const ChunkWarmup = ({ enabled }: { enabled: boolean }) => {
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const scheduleIdle = (cb: () => void) => {
      const idle = (window as any).requestIdleCallback as
        | ((handler: () => void, options?: { timeout: number }) => number)
        | undefined;
      if (idle) return idle(cb, { timeout: 1500 });
      return window.setTimeout(cb, 350);
    };
    const cancelIdle = (id: number) => {
      const cancel = (window as any).cancelIdleCallback as ((handle: number) => void) | undefined;
      if (cancel) cancel(id);
      else window.clearTimeout(id);
    };

    const id = scheduleIdle(() => {
      if (cancelled) return;
      void import("@/pages/Calendar");
      void import("@/pages/tasks/TasksPage");
      void import("@/pages/projects/ProjectsPage");
      void import("@/pages/Profile");
      void import("@/components/auth/FaceLogin");
      void import("@/components/auth/QrLogin");
    });

    return () => {
      cancelled = true;
      cancelIdle(id);
    };
  }, [enabled]);

  return null;
};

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
      <div className="flex min-h-screen items-center justify-center bg-[hsl(40_22%_97%)]">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-primary" />
      </div>
    );
  }

  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-[hsl(40_22%_97%)]">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-primary" />
      </div>
    }>
      <ChunkWarmup enabled={isAuthenticated} />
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
            <CoreHome />
          </ProtectedRoute>
        } />

        <Route path="/analytics" element={
          <ProtectedRoute roles={ROLES.ALL}>
            <Analytics />
          </ProtectedRoute>
        } />

        <Route path="/calendar" element={
          <ProtectedRoute roles={ROLES.ALL} feature={'nav.calendar'}>
            <Calendar />
          </ProtectedRoute>
        } />

        {/* Tâches */}
        <Route path="/tasks" element={
          <ProtectedRoute roles={ROLES.ALL} feature={'nav.tasks'}>
            <TasksPage />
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

        <Route path="/profile" element={
          <ProtectedRoute roles={ROLES.ALL}>
            <Profile />
          </ProtectedRoute>
        } />
        <Route path="/user/profile" element={
          <ProtectedRoute roles={ROLES.ALL}>
            <Profile />
          </ProtectedRoute>
        } />
        <Route path="/settings" element={
          <ProtectedRoute roles={ROLES.ALL}>
            <UserSettings />
          </ProtectedRoute>
        } />
        <Route path="/help" element={
          <ProtectedRoute roles={ROLES.ALL}>
            <Help />
          </ProtectedRoute>
        } />

        <Route path="/notifications" element={
          <ProtectedRoute roles={ROLES.ALL}>
            <Notifications />
          </ProtectedRoute>
        } />

        <Route path="/admin/user-management" element={
          <ProtectedRoute roles={['Super Admin', 'Admin'] as UserRole[]}>
            <UserManagement />
          </ProtectedRoute>
        } />

        {/* Route de secours pour les pages non trouvées */}
        <Route path="*" element={
          <ProtectedRoute roles={ROLES.ALL}>
            <NotFound />
          </ProtectedRoute>
        } />

      </Route>
      
      {/* 404 - Page non trouvée (hors des routes protégées) */}
      <Route path="404" element={<NotFound />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  );
};

// ScrollToTop — resets scroll position on every route change
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
};

// Main App Component (toasters are rendered in main.tsx)
const App = () => (
  <>
    <ScrollToTop />
    <SpotlightSearch />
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
