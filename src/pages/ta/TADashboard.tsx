import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { CheckCircle, Clock, AlertCircle, Bell, Calendar, BarChart2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import taskService, { Task } from "@/services/api/taskService";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { countUnreadNotifications, listNotificationsForUser, DbNotification } from "@/services/db/localDb";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { projectService } from "@/services/api/projectService";
import taPerformance from "@/services/api/taPerformance";
import { AppleCard } from "@/components/ui/AppleCard";

const TADashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  // Données dynamiques
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [unreadNotifs, setUnreadNotifs] = useState<number>(0);
  const [lastNotifAgo, setLastNotifAgo] = useState<string | null>(null);
  const [notifs, setNotifs] = useState<DbNotification[]>([]);
  // Log work form
  const [logDate, setLogDate] = useState<string>(() => new Date().toISOString().slice(0,10));
  const [logProjectId, setLogProjectId] = useState<string>('');
  const [logHours, setLogHours] = useState<string>('');
  const [logUnits, setLogUnits] = useState<string>('');
  const [logNotes, setLogNotes] = useState<string>('');

  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.getProjects(),
    staleTime: 5 * 60 * 1000,
  });

  // Mes objectifs (mois courant)
  const [month, setMonth] = useState<string>(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2,'0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}`;
  });
  const periodFrom = `${month}-01`;
  const periodTo = (() => {
    const y = Number(month.slice(0,4)); const m = Number(month.slice(5,7));
    const last = new Date(y, m, 0).getDate();
    return `${month}-${String(last).padStart(2,'0')}`;
  })();
  const [objectives, setObjectives] = useState<any[]>([]);
  const [perf, setPerf] = useState<Record<string, any>>({}); // projectId -> agg

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const { tasks: myTasks } = await taskService.getMyTasks({ limit: 50 });
        if (!mounted) return;
        setTasks(myTasks);
      } catch (e: any) {
        if (!mounted) return;
        setError(e?.message || 'Impossible de charger vos tâches');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [user?.id]);

  // Load TA objectives for the month and compute perf per project
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        if (!user?.id) return;
        const objs = await taPerformance.listObjectives({ taId: user.id, from: periodFrom, to: periodTo });
        if (!mounted) return;
        setObjectives(objs);
        // Compute perf per project for the same period
        const projIds = Array.from(new Set(objs.map((o: any) => o.projectId)));
        const entries: Record<string, any> = {};
        await Promise.all(projIds.map(async (pid) => {
          const a = await taPerformance.computeTAProjectPerformance({ taId: user.id!, projectId: pid, from: periodFrom, to: periodTo });
          entries[pid] = a;
        }));
        if (!mounted) return;
        setPerf(entries);
      } catch {
        setObjectives([]); setPerf({});
      }
    };
    load();
    return () => { mounted = false; };
  }, [user?.id, periodFrom, periodTo]);

  // Charger les notifications locales (non-lus et dernière notification)
  useEffect(() => {
    if (!user?.id) return;
    try {
      const c = countUnreadNotifications(user.id);
      setUnreadNotifs(c);
      const list = listNotificationsForUser(user.id);
      setNotifs(list);
      if (list.length) {
        setLastNotifAgo(formatDistanceToNow(new Date(list[0].createdAt), { addSuffix: true, locale: fr }));
      } else {
        setLastNotifAgo(null);
      }
    } catch {
      setUnreadNotifs(0);
      setNotifs([]);
      setLastNotifAgo(null);
    }
  }, [user?.id]);

  // Réagir aux changements de la base locale
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!user?.id) return;
      if (e.key && e.key !== 'app_local_db_v1') return;
      try {
        setUnreadNotifs(countUnreadNotifications(user.id));
        const list = listNotificationsForUser(user.id);
        setNotifs(list);
        setLastNotifAgo(list.length ? formatDistanceToNow(new Date(list[0].createdAt), { addSuffix: true, locale: fr }) : null);
      } catch {}
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [user?.id]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Complétée</Badge>;
      case 'in-progress':
      case 'in_progress':
        return <Badge className="bg-primary/10 text-primary hover:bg-primary/15">En cours</Badge>;
      case 'pending':
        return <Badge variant="outline">En attente</Badge>;
      default:
        return <Badge variant="outline">Inconnu</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'Haute':
        return <Badge variant="destructive">Haute</Badge>;
      case 'Moyenne':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Moyenne</Badge>;
      case 'Basse':
        return <Badge variant="secondary">Basse</Badge>;
      default:
        return <Badge variant="outline">Non définie</Badge>;
    }
  };

  const completedTasks = useMemo(() => (tasks || []).filter(task => task.status === 'completed').length, [tasks]);
  const inProgressTasks = useMemo(() => (tasks || []).filter(task => task.status === 'in_progress').length, [tasks]);
  const pendingTasks = useMemo(() => (tasks || []).filter(task => task.status === 'pending').length, [tasks]);
  const completionRate = useMemo(() => Math.round((completedTasks / ((tasks || []).length || 1)) * 100) || 0, [completedTasks, tasks?.length]);
  // unreadMessages est calculé depuis le stockage local ci-dessus

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Bienvenue {user?.fullName}</h1>
          <p className="text-muted-foreground">Espace agent — missions et tâches (DGAP)</p>
        </div>
      </div>

      {/* KPI Apple-like */}
      <div className="grid grid-cols-1 xs:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4 xl:gap-6 mb-8">
        <AppleCard className="glass shadow-2xl shadow-emerald-500/10">
          <CardHeader className="pb-1">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Tâches complétées</CardTitle>
              <CheckCircle className="h-5 w-5 text-green-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl md:text-4xl font-bold tracking-tight">{completedTasks}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {completedTasks > 0 ? 'Bravo, continuez ainsi !' : 'Aucune tâche complétée pour le moment'}
            </p>
          </CardContent>
        </AppleCard>

        <AppleCard className="glass shadow-2xl shadow-primary/10">
          <CardHeader className="pb-1">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Taux de complétion</CardTitle>
              <BarChart2 className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl md:text-4xl font-bold tracking-tight">{completionRate}%</div>
            <div className="mt-2">
              <Progress value={completionRate} className="h-2" />
            </div>
          </CardContent>
        </AppleCard>

        <AppleCard className="glass shadow-2xl shadow-amber-500/10">
          <CardHeader className="pb-1">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Notifications non lues</CardTitle>
              <Bell className="h-5 w-5 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl md:text-4xl font-bold tracking-tight">{unreadNotifs}</div>
            <p className="text-xs text-muted-foreground mt-1">Dernière notification {lastNotifAgo ?? '—'}</p>
          </CardContent>
        </AppleCard>
      </div>

      {/* Log work rapide */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Enregistrer mon activité</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div>
            <div className="text-xs text-muted-foreground mb-1">Date</div>
            <Input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <div className="text-xs text-muted-foreground mb-1">Mission</div>
            <Select value={(logProjectId || '') as any} onValueChange={setLogProjectId}>
              <SelectTrigger><SelectValue placeholder="Choisir une mission" /></SelectTrigger>
              <SelectContent>
                {(projects || []).map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Heures</div>
            <Input type="number" inputMode="decimal" value={logHours} onChange={(e) => setLogHours(e.target.value)} />
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Unités</div>
            <Input type="number" inputMode="numeric" value={logUnits} onChange={(e) => setLogUnits(e.target.value)} />
          </div>
          <div className="md:col-span-5">
            <Input placeholder="Note (facultatif)" value={logNotes} onChange={(e) => setLogNotes(e.target.value)} />
          </div>
          <div className="md:col-span-5">
            <Button onClick={async () => {
              if (!user?.id || !logProjectId) return;
              await taPerformance.addLog({ taId: user.id, projectId: logProjectId, date: logDate, hours: logHours ? Number(logHours) : undefined, units: logUnits ? Number(logUnits) : undefined, notes: logNotes || undefined });
              setLogHours(''); setLogUnits(''); setLogNotes('');
            }}>Enregistrer</Button>
          </div>
        </CardContent>
      </Card>

      {/* Mes objectifs (mois courant) */}
      <Card className="mt-6">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">Mes objectifs</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Mois</span>
              <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="h-8 w-[145px]" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {(objectives || []).length === 0 ? (
            <div className="text-sm text-muted-foreground">Aucun objectif défini ce mois.</div>
          ) : (
            <div className="space-y-3">
              {Array.from(new Set((objectives || []).map((o: any) => o.projectId))).map((pid) => {
                const agg = perf[pid] || { hours:0, units:0, target:{ targetHours:0, targetUnits:0, targetTasks:0 }, attainment:{ hoursRate:0, unitsRate:0, tasksRate:0 } };
                const name = (projects || []).find((p: any) => p.id === pid)?.name || pid;
                return (
                  <div key={pid} className="border rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div className="font-medium">{name}</div>
                      <div className="text-xs text-muted-foreground">{periodFrom} → {periodTo}</div>
                    </div>
                    <div className="grid gap-2 md:grid-cols-3 mt-3">
                      <div>
                        <div className="text-[11px] text-muted-foreground">Heures: {agg.hours} / {agg.target.targetHours || 0} ({agg.attainment.hoursRate}%)</div>
                        <Progress value={agg.attainment.hoursRate} className="h-2" />
                      </div>
                      <div>
                        <div className="text-[11px] text-muted-foreground">Unités: {agg.units} / {agg.target.targetUnits || 0} ({agg.attainment.unitsRate}%)</div>
                        <Progress value={agg.attainment.unitsRate} className="h-2" />
                      </div>
                      <div>
                        <div className="text-[11px] text-muted-foreground">Tâches: {agg.tasksCompleted || 0} / {agg.target.targetTasks || 0} ({agg.attainment.tasksRate}%)</div>
                        <Progress value={agg.attainment.tasksRate} className="h-2" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Mes tâches récentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loading ? (
                <div className="text-sm text-muted-foreground">Chargement…</div>
              ) : error ? (
                <div className="text-sm text-red-600">{error}</div>
              ) : (tasks || []).length === 0 ? (
                <div className="text-sm text-muted-foreground">Aucune tâche assignée.</div>
              ) : (tasks || []).map((task) => (
                <div key={task.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium">{task.title}</h3>
                      <p className="text-sm text-muted-foreground">{task.category || 'Tâche'}</p>
                    </div>
                    <div className="flex space-x-2">
                      {getStatusBadge(task.status as any)}
                      {task.priority && getPriorityBadge(
                        task.priority === 'high' ? 'Haute' : task.priority === 'medium' ? 'Moyenne' : task.priority === 'low' ? 'Basse' : 'Haute'
                      )}
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span>Progression</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate('/tasks')}
                        aria-label={`Voir détails de la tâche ${task.title}`}
                      >
                        Détails
                      </Button>
                    </div>
                    <Progress value={task.actualHours && task.estimatedHours ? Math.min(100, Math.round((task.actualHours / task.estimatedHours) * 100)) : task.status === 'completed' ? 100 : 0} className="h-2" />
                  </div>
                  <div className="mt-2 flex items-center text-xs text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5 mr-1" />
                    <span>Échéance: {task.dueDate ? task.dueDate : '—'}</span>
                  </div>
                </div>
              ))}
            </div>
            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={() => navigate('/tasks')}
              aria-label="Voir toutes les tâches"
            >
              Voir toutes les tâches
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Notifications récentes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {(notifs || []).slice(0,3).map((n) => (
                  <div key={n.id} className={`p-3 rounded-lg ${!n.read ? 'bg-primary/5' : ''}`}>
                    <div className="flex items-start">
                      <div className={`h-2 w-2 rounded-full mt-2 mr-3 ${!n.read ? 'bg-primary/50' : 'bg-transparent'}`} />
                      <div className="flex-1">
                        <p className="text-sm font-medium truncate">{n.title}</p>
                        <p className="text-sm">{n.content}</p>
                        <p className="text-xs text-muted-foreground mt-1">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: fr })}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <Button
                variant="ghost"
                className="w-full mt-4"
                onClick={() => navigate('/notifications')}
                aria-label="Voir toutes les notifications"
              >
                Voir toutes les notifications
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Statistiques rapides</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center mr-3">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium">Tâches terminées</p>
                      <p className="text-sm text-muted-foreground">{completedTasks} tâches</p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold">{completedTasks}</div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center mr-3">
                      <Clock className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">En cours</p>
                      <p className="text-sm text-muted-foreground">{inProgressTasks} tâches</p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold">{inProgressTasks}</div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center mr-3">
                      <AlertCircle className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="font-medium">En attente</p>
                      <p className="text-sm text-muted-foreground">{pendingTasks} tâches</p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold">{pendingTasks}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TADashboard;
