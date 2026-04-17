import { useState, useMemo, useCallback } from "react";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  isToday,
  getDay,
  parseISO,
  differenceInMinutes,
} from "date-fns";
import { fr } from "date-fns/locale";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  LayoutList,
  CalendarDays,
  Users,
  LogIn,
  LogOut,
  Clock,
  X,
  TrendingUp,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import activityLogService, { ActivityLog } from "@/services/activityLogService";
import { useAuth } from "@/contexts/AuthContext";

// ─── Types ────────────────────────────────────────────────────────────────────

type ViewMode = "calendar" | "list";
type NavDirection = "left" | "right" | null;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const ADMIN_ROLES = [
  "Super Admin",
  "Admin",
  "DGAP-DIR",
  "DGAP-DC-AJ",
  "DGAP-DC-RH",
  "DGAP-DC-FIN",
];

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}

// Palette déterministe de couleurs d'avatar basée sur l'userId
const AVATAR_COLORS = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-cyan-500",
  "bg-fuchsia-500",
  "bg-teal-500",
];

function avatarColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function presenceIntensityClass(count: number): string {
  if (count === 0) return "bg-muted-foreground/30";
  if (count <= 2) return "bg-green-300";
  if (count <= 5) return "bg-green-500";
  return "bg-green-700";
}

/** Renvoie le couple {login, logout} pour chaque utilisateur dans une liste de logs */
function pairSessions(
  logs: ActivityLog[]
): { log: ActivityLog; logoutLog?: ActivityLog; duration?: number }[] {
  const logins = logs.filter((l) => l.action === "login");
  const logouts = logs.filter((l) => l.action === "logout");

  return logins.map((login) => {
    const logoutLog = logouts.find((lo) => lo.userId === login.userId);
    const duration = logoutLog
      ? differenceInMinutes(parseISO(logoutLog.timestamp), parseISO(login.timestamp))
      : undefined;
    return { log: login, logoutLog, duration };
  });
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h${m}m` : `${h}h`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

interface AvatarBubbleProps {
  name: string;
  userId: string;
  size?: "sm" | "xs";
}

function AvatarBubble({ name, userId, size = "sm" }: AvatarBubbleProps) {
  const sizeClass = size === "xs" ? "w-5 h-5 text-[9px]" : "w-7 h-7 text-xs";
  return (
    <span
      className={`${sizeClass} rounded-full ${avatarColor(
        userId
      )} text-white font-bold flex items-center justify-center shrink-0 ring-2 ring-background`}
    >
      {getInitials(name)}
    </span>
  );
}

interface KpiCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
  delay: number;
}

function KpiCard({ icon, label, value, color, delay }: KpiCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className="rounded-xl border bg-card p-4 flex items-center gap-3 shadow-sm"
    >
      <div className={`p-2 rounded-lg ${color}`}>{icon}</div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-bold">{value}</p>
      </div>
    </motion.div>
  );
}

// ─── Preview popover for a calendar cell ──────────────────────────────────────

interface DayPreviewProps {
  date: Date;
  dayLogs: ActivityLog[];
  onSelect: (date: Date) => void;
}

function DayCell({ date, dayLogs: allDayLogs, onSelect }: DayPreviewProps) {
  const isCurrentDay = isToday(date);
  const loginLogs = allDayLogs.filter((l) => l.action === "login");
  const intensity = presenceIntensityClass(loginLogs.length);

  // Utilisateurs uniques pour les avatars empilés
  const uniqueUsers = useMemo(() => {
    const seen = new Set<string>();
    return loginLogs.filter((l) => {
      if (seen.has(l.userId)) return false;
      seen.add(l.userId);
      return true;
    });
  }, [loginLogs]);

  const visibleAvatars = uniqueUsers.slice(0, 3);
  const overflow = uniqueUsers.length - 3;

  const sessions = useMemo(() => pairSessions(allDayLogs), [allDayLogs]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <motion.div
          whileHover={{ scale: 1.03, zIndex: 10 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => loginLogs.length > 0 && onSelect(date)}
          className={`relative min-h-[80px] md:min-h-[100px] rounded-xl border p-1.5 cursor-pointer transition-all
            bg-card hover:bg-primary/5 hover:border-primary/30 hover:shadow-md
            ${isCurrentDay ? "ring-2 ring-primary border-primary" : ""}
          `}
        >
          {/* Numéro du jour */}
          <span
            className={`text-sm font-semibold rounded-full w-6 h-6 flex items-center justify-center
              ${isCurrentDay ? "bg-primary text-primary-foreground" : "text-foreground"}
            `}
          >
            {format(date, "d")}
          </span>

          {/* Point d'intensité */}
          {loginLogs.length > 0 && (
            <span
              className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${intensity}`}
            />
          )}

          {/* Mini avatars empilés */}
          {visibleAvatars.length > 0 && (
            <div className="mt-1 flex -space-x-1.5">
              {visibleAvatars.map((l) => (
                <AvatarBubble key={l.userId} name={l.userName} userId={l.userId} size="xs" />
              ))}
              {overflow > 0 && (
                <span className="w-5 h-5 rounded-full bg-muted text-muted-foreground text-[9px] font-bold flex items-center justify-center ring-2 ring-background">
                  +{overflow}
                </span>
              )}
            </div>
          )}
        </motion.div>
      </PopoverTrigger>

      {sessions.length > 0 && (
        <PopoverContent
          side="right"
          align="start"
          className="w-72 p-0 shadow-xl rounded-xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-primary px-3 py-2 flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-primary-foreground/80" />
            <span className="text-sm font-semibold text-primary-foreground">
              {format(date, "EEEE d MMMM", { locale: fr })}
            </span>
            <Badge variant="secondary" className="ml-auto text-[10px]">
              {loginLogs.length} connexion{loginLogs.length > 1 ? "s" : ""}
            </Badge>
          </div>
          <ScrollArea className="max-h-60">
            <div className="p-2 space-y-1">
              {sessions.map(({ log, logoutLog, duration }) => (
                <div
                  key={log.id}
                  className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-muted/50 transition-colors"
                >
                  <AvatarBubble name={log.userName} userId={log.userId} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{log.userName}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{log.userRole}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] font-mono text-emerald-600">
                      {format(parseISO(log.timestamp), "HH:mm")}
                    </p>
                    {logoutLog && (
                      <p className="text-[10px] font-mono text-rose-500">
                        {format(parseISO(logoutLog.timestamp), "HH:mm")}
                      </p>
                    )}
                    {duration !== undefined && (
                      <p className="text-[10px] text-muted-foreground">{formatDuration(duration)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
          <div className="border-t px-3 py-2">
            <button
              onClick={() => onSelect(date)}
              className="text-xs text-primary hover:underline font-medium"
            >
              Voir le détail complet →
            </button>
          </div>
        </PopoverContent>
      )}
    </Popover>
  );
}

// ─── Detail Sheet ─────────────────────────────────────────────────────────────

interface DetailSheetProps {
  date: Date | null;
  logs: ActivityLog[];
  isAdmin: boolean;
  onClose: () => void;
}

function DetailSheet({ date, logs, isAdmin, onClose }: DetailSheetProps) {
  const [filterUser, setFilterUser] = useState("all");

  const dayLogs = useMemo(() => {
    if (!date) return [];
    const day = format(date, "yyyy-MM-dd");
    return logs.filter((l) => l.timestamp.slice(0, 10) === day);
  }, [date, logs]);

  const users = useMemo(
    () => activityLogService.getUsersFromLogsSync(dayLogs),
    [dayLogs]
  );

  const filteredLogins = useMemo(() => {
    const logins = dayLogs.filter((l) => l.action === "login");
    if (filterUser === "all") return logins;
    return logins.filter((l) => l.userId === filterUser);
  }, [dayLogs, filterUser]);

  const sessions = useMemo(() => pairSessions(
    filterUser === "all"
      ? dayLogs
      : dayLogs.filter((l) => l.userId === filterUser)
  ), [dayLogs, filterUser]);

  return (
    <Sheet open={!!date} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md p-0 flex flex-col"
      >
        <SheetHeader className="bg-primary text-primary-foreground px-5 py-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-primary-foreground text-base font-semibold">
              Présences du{" "}
              {date ? format(date, "EEEE d MMMM yyyy", { locale: fr }) : ""}
            </SheetTitle>
            <Button
              variant="ghost"
              size="icon"
              className="text-primary-foreground hover:bg-primary-foreground/20"
              onClick={onClose}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-primary-foreground/70 text-xs mt-0.5">
            {filteredLogins.length} connexion{filteredLogins.length !== 1 ? "s" : ""} enregistrée
            {filteredLogins.length !== 1 ? "s" : ""}
          </p>
        </SheetHeader>

        {isAdmin && users.length > 0 && (
          <div className="px-4 py-3 border-b">
            <Select value={filterUser} onValueChange={setFilterUser}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue placeholder="Tous les utilisateurs" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les utilisateurs</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <ScrollArea className="flex-1 px-4 py-3">
          {sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
              <CalendarDays className="w-10 h-10 mb-2 opacity-30" />
              <p className="text-sm">Aucune connexion enregistrée</p>
            </div>
          ) : (
            <div className="space-y-2">
              {sessions.map(({ log, logoutLog, duration }) => (
                <div
                  key={log.id}
                  className="flex items-center gap-3 rounded-xl border bg-card p-3 hover:bg-primary/5 transition-colors"
                >
                  <AvatarBubble name={log.userName} userId={log.userId} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{log.userName}</p>
                    <p className="text-xs text-muted-foreground truncate">{log.userRole}</p>
                  </div>
                  <div className="text-right text-xs shrink-0 space-y-0.5">
                    <div className="flex items-center gap-1 text-emerald-600 justify-end">
                      <LogIn className="w-3 h-3" />
                      <span className="font-mono">{format(parseISO(log.timestamp), "HH:mm:ss")}</span>
                    </div>
                    {logoutLog && (
                      <div className="flex items-center gap-1 text-rose-500 justify-end">
                        <LogOut className="w-3 h-3" />
                        <span className="font-mono">{format(parseISO(logoutLog.timestamp), "HH:mm:ss")}</span>
                      </div>
                    )}
                    {duration !== undefined && (
                      <div className="flex items-center gap-1 text-muted-foreground justify-end">
                        <Clock className="w-3 h-3" />
                        <span>{formatDuration(duration)}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

// ─── List View ────────────────────────────────────────────────────────────────

interface ListViewProps {
  logs: ActivityLog[];
  isAdmin: boolean;
  currentUserId: string;
}

function ListView({ logs, isAdmin, currentUserId }: ListViewProps) {
  const [filterUser, setFilterUser] = useState(isAdmin ? "all" : currentUserId);

  const users = useMemo(
    () => activityLogService.getUsersFromLogsSync(logs),
    [logs]
  );

  const sessions = useMemo(() => {
    const filtered =
      filterUser === "all"
        ? logs
        : logs.filter((l) => l.userId === filterUser);
    return pairSessions(filtered);
  }, [logs, filterUser]);

  return (
    <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <h3 className="font-semibold text-sm">Journal des connexions</h3>
        {isAdmin && (
          <Select value={filterUser} onValueChange={setFilterUser}>
            <SelectTrigger className="w-[200px] h-8 text-sm">
              <SelectValue placeholder="Tous les utilisateurs" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les utilisateurs</SelectItem>
              {users.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
          <LayoutList className="w-8 h-8 mb-2 opacity-30" />
          <p className="text-sm">Aucun enregistrement</p>
        </div>
      ) : (
        <ScrollArea className="max-h-[60vh]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Utilisateur</TableHead>
                <TableHead>Rôle</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Connexion</TableHead>
                <TableHead>Déconnexion</TableHead>
                <TableHead>Durée</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map(({ log, logoutLog, duration }) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <AvatarBubble name={log.userName} userId={log.userId} size="xs" />
                      <span className="text-sm font-medium">{log.userName}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground">{log.userRole}</span>
                  </TableCell>
                  <TableCell className="text-xs">
                    {format(parseISO(log.timestamp), "d MMM yyyy", { locale: fr })}
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-mono text-emerald-600">
                      {format(parseISO(log.timestamp), "HH:mm:ss")}
                    </span>
                  </TableCell>
                  <TableCell>
                    {logoutLog ? (
                      <span className="text-xs font-mono text-rose-500">
                        {format(parseISO(logoutLog.timestamp), "HH:mm:ss")}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {duration !== undefined ? (
                      <span className="text-xs text-muted-foreground">{formatDuration(duration)}</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Calendar() {
  const { user } = useAuth();
  const isAdmin = ADMIN_ROLES.includes(user?.role ?? "");

  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [view, setView] = useState<ViewMode>("calendar");
  const [direction, setDirection] = useState<NavDirection>(null);

  // ── Data fetching ──────────────────────────────────────────────────────────
  const { data: logs = [], isLoading } = useQuery<ActivityLog[]>({
    queryKey: ["activity-logs", format(currentDate, "yyyy-MM")],
    queryFn: () => activityLogService.getAll(),
    staleTime: 30_000,
  });

  // ── Group logs by date ─────────────────────────────────────────────────────
  const logsByDate = useMemo(() => {
    const map: Record<string, ActivityLog[]> = {};
    logs.forEach((log) => {
      const day = log.timestamp.slice(0, 10);
      if (!map[day]) map[day] = [];
      map[day].push(log);
    });
    return map;
  }, [logs]);

  // ── Month logs for KPIs ────────────────────────────────────────────────────
  const monthLogs = useMemo(() => {
    const prefix = format(currentDate, "yyyy-MM");
    return logs.filter((l) => l.timestamp.startsWith(prefix));
  }, [logs, currentDate]);

  const kpis = useMemo(() => {
    const loginLogs = monthLogs.filter((l) => l.action === "login");
    const logoutLogs = monthLogs.filter((l) => l.action === "logout");
    const uniqueUsers = new Set(loginLogs.map((l) => l.userId)).size;

    // Calcul durée moyenne des sessions
    let totalMinutes = 0;
    let pairedCount = 0;
    loginLogs.forEach((login) => {
      const lo = logoutLogs.find(
        (lo) =>
          lo.userId === login.userId &&
          lo.timestamp > login.timestamp
      );
      if (lo) {
        totalMinutes += differenceInMinutes(
          parseISO(lo.timestamp),
          parseISO(login.timestamp)
        );
        pairedCount++;
      }
    });
    const avgMinutes = pairedCount > 0 ? Math.round(totalMinutes / pairedCount) : 0;

    return {
      totalLogins: loginLogs.length,
      activeUsers: uniqueUsers,
      totalLogouts: logoutLogs.length,
      avgDuration: avgMinutes,
    };
  }, [monthLogs]);

  // ── Calendar grid ──────────────────────────────────────────────────────────
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Offset pour faire commencer le lundi (0) → dimanche (6)
  const firstDayOffset = useMemo(() => {
    const day = getDay(monthStart); // 0=dimanche
    return day === 0 ? 6 : day - 1;
  }, [monthStart]);

  // ── Navigation ─────────────────────────────────────────────────────────────
  const goNext = useCallback(() => {
    setDirection("left");
    setCurrentDate((d) => addMonths(d, 1));
  }, []);

  const goPrev = useCallback(() => {
    setDirection("right");
    setCurrentDate((d) => subMonths(d, 1));
  }, []);

  const goToday = useCallback(() => {
    const today = new Date();
    setDirection(today > currentDate ? "left" : "right");
    setCurrentDate(today);
    setSelectedDate(today);
  }, [currentDate]);

  const handleDaySelect = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

  // ── Slide animation variants ───────────────────────────────────────────────
  const slideVariants = {
    enter: (dir: NavDirection) => ({
      x: dir === "left" ? 60 : -60,
      opacity: 0,
    }),
    center: { x: 0, opacity: 1 },
    exit: (dir: NavDirection) => ({
      x: dir === "left" ? -60 : 60,
      opacity: 0,
    }),
  };

  const WEEK_DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-primary" />
            Pointage &amp; Présences
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Suivi des présences et connexions DGAP
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Vue toggle */}
          <div className="flex rounded-lg border overflow-hidden">
            <Button
              variant={view === "calendar" ? "default" : "ghost"}
              size="sm"
              className="rounded-none h-8 px-3"
              onClick={() => setView("calendar")}
            >
              <CalendarDays className="w-3.5 h-3.5 mr-1.5" />
              Calendrier
            </Button>
            <Separator orientation="vertical" className="h-8" />
            <Button
              variant={view === "list" ? "default" : "ghost"}
              size="sm"
              className="rounded-none h-8 px-3"
              onClick={() => setView("list")}
            >
              <LayoutList className="w-3.5 h-3.5 mr-1.5" />
              Liste
            </Button>
          </div>

          {/* Navigation mois */}
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={goPrev}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <AnimatePresence mode="wait" custom={direction}>
              <motion.span
                key={format(currentDate, "yyyy-MM")}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="min-w-[140px] text-center text-sm font-semibold capitalize"
              >
                {format(currentDate, "MMMM yyyy", { locale: fr })}
              </motion.span>
            </AnimatePresence>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={goNext}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <Button variant="outline" size="sm" className="h-8" onClick={goToday}>
            Aujourd'hui
          </Button>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard
          icon={<LogIn className="w-4 h-4 text-emerald-600" />}
          label="Total connexions"
          value={kpis.totalLogins}
          color="bg-emerald-50 dark:bg-emerald-950"
          delay={0}
        />
        <KpiCard
          icon={<Users className="w-4 h-4 text-blue-600" />}
          label="Utilisateurs actifs"
          value={kpis.activeUsers}
          color="bg-blue-50 dark:bg-blue-950"
          delay={0.05}
        />
        <KpiCard
          icon={<LogOut className="w-4 h-4 text-rose-500" />}
          label="Déconnexions"
          value={kpis.totalLogouts}
          color="bg-rose-50 dark:bg-rose-950"
          delay={0.1}
        />
        <KpiCard
          icon={<TrendingUp className="w-4 h-4 text-violet-600" />}
          label="Durée moy. session"
          value={kpis.avgDuration > 0 ? formatDuration(kpis.avgDuration) : "—"}
          color="bg-violet-50 dark:bg-violet-950"
          delay={0.15}
        />
      </div>

      {/* ── Calendar View ── */}
      {view === "calendar" && (
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={format(currentDate, "yyyy-MM")}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.22, ease: "easeInOut" }}
          >
            {/* Desktop grid — hidden on mobile */}
            <div className="hidden sm:block rounded-xl border bg-card shadow-sm overflow-hidden">
              {/* Day headers */}
              <div className="grid grid-cols-7 border-b">
                {WEEK_DAYS.map((d) => (
                  <div
                    key={d}
                    className="py-2 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide"
                  >
                    {d}
                  </div>
                ))}
              </div>

              {/* Days grid */}
              <div className="grid grid-cols-7 gap-1 p-2">
                {/* Leading empty cells */}
                {Array.from({ length: firstDayOffset }).map((_, i) => (
                  <div key={`pad-${i}`} className="min-h-[80px] md:min-h-[100px]" />
                ))}

                {/* Month days */}
                {monthDays.map((day, i) => {
                  const key = format(day, "yyyy-MM-dd");
                  const dayLogs = logsByDate[key] ?? [];
                  return (
                    <motion.div
                      key={key}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: i * 0.012 }}
                    >
                      <DayCell
                        date={day}
                        dayLogs={dayLogs}
                        onSelect={handleDaySelect}
                      />
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Mobile: simplified list */}
            <div className="sm:hidden space-y-2">
              {isLoading ? (
                <div className="text-center py-10 text-muted-foreground text-sm">
                  Chargement…
                </div>
              ) : monthDays
                  .filter((d) => {
                    const key = format(d, "yyyy-MM-dd");
                    return (logsByDate[key] ?? []).length > 0;
                  })
                  .length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <CalendarDays className="w-12 h-12 mb-3 opacity-20" />
                  <p className="text-sm font-medium">Aucune activité ce mois</p>
                  <p className="text-xs mt-1">Les connexions apparaîtront ici</p>
                </div>
              ) : (
                monthDays.map((day) => {
                  const key = format(day, "yyyy-MM-dd");
                  const dayLogs = logsByDate[key] ?? [];
                  if (dayLogs.length === 0) return null;
                  const loginCount = dayLogs.filter((l) => l.action === "login").length;
                  return (
                    <button
                      key={key}
                      onClick={() => handleDaySelect(day)}
                      className="w-full flex items-center gap-3 rounded-xl border bg-card p-3 hover:bg-primary/5 transition-colors text-left"
                    >
                      <div
                        className={`w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 ${
                          isToday(day) ? "bg-primary text-primary-foreground" : "bg-muted"
                        }`}
                      >
                        <span className="text-[10px] uppercase font-medium opacity-70">
                          {format(day, "EEE", { locale: fr })}
                        </span>
                        <span className="text-sm font-bold leading-none">
                          {format(day, "d")}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium capitalize">
                          {format(day, "EEEE d MMMM", { locale: fr })}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {loginCount} connexion{loginCount > 1 ? "s" : ""}
                        </p>
                      </div>
                      <span className={`w-2 h-2 rounded-full ${presenceIntensityClass(loginCount)}`} />
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      )}

      {/* ── List View ── */}
      {view === "list" && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <ListView
            logs={logs}
            isAdmin={isAdmin}
            currentUserId={user?.id ?? ""}
          />
        </motion.div>
      )}

      {/* ── Empty state (calendar, no data) ── */}
      {view === "calendar" && !isLoading && logs.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex flex-col items-center"
          >
            <CalendarDays className="w-16 h-16 mb-4 opacity-15" />
            <p className="text-base font-medium">Aucune activité enregistrée</p>
            <p className="text-sm mt-1 max-w-xs text-center">
              Les connexions et déconnexions apparaîtront ici au fil du temps.
            </p>
          </motion.div>
        </div>
      )}

      {/* ── Detail Sheet ── */}
      <DetailSheet
        date={selectedDate}
        logs={logs}
        isAdmin={isAdmin}
        onClose={() => setSelectedDate(null)}
      />
    </div>
  );
}
