import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectService } from '@/services/api/projectService';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Project, ProjectQuotaRow, ProjectSummary } from '@/types/project';
import { toast } from '@/components/ui/use-toast';
import { createNotificationsForUsers } from '@/services/db/localDb';
import { ArrowLeft, Plus, Trash2, Pencil, CheckCircle2, Circle, Clock3, AlertTriangle, FolderKanban, ClipboardList, BarChart3, Settings2 } from 'lucide-react';
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import userService from '@/services/api/userService';
import { taskService } from '@/services/api/taskService';
import type { Task, CreateTaskData } from '@/services/api/taskService';
import {
  ADMIN_UI_ROLES,
  DGAP_CONTROL_ROLES,
  DGAP_OPERATIONAL_AXES,
  DGAP_PROJECT_LEAD_ROLES,
  DGAP_SUPERVISION_ROLES,
  DGAP_MISSION_TYPES,
  DRAP_LIST,
  ESTABLISHMENT_CAPACITY_OPTIONS,
  ESTABLISHMENT_TYPE_OPTIONS,
} from '@/config/dgapReference';

const ProjectDetail = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['project', id],
    queryFn: () => projectService.getProjectById(id),
    enabled: !!id,
  });

  const queryClient = useQueryClient();
  const roleNow = String(user?.role || '');
  const canEdit = !!user && [...ADMIN_UI_ROLES, ...DGAP_PROJECT_LEAD_ROLES].includes(roleNow);
  const isAdmin = !!user && ADMIN_UI_ROLES.includes(roleNow);
  const canApprove = !!user && [...ADMIN_UI_ROLES, ...DGAP_CONTROL_ROLES, "DRAP-DIR"].includes(roleNow);
  const canHoldClose = !!user && [...ADMIN_UI_ROLES, ...DGAP_PROJECT_LEAD_ROLES, ...DGAP_SUPERVISION_ROLES].includes(roleNow);

  // ── Tabs ──────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState('apercu');

  // ── Delete project dialog ─────────────────────────────────────────────────
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false);
  const deleteProjectMutation = useMutation({
    mutationFn: () => projectService.deleteProject(data?.id || id),
    onSuccess: () => {
      toast({ title: 'Mission supprimée' });
      navigate('/projects');
    },
    onError: (e: any) => toast({ title: 'Erreur', description: e?.message, variant: 'destructive' }),
  });

  // ── Tasks ─────────────────────────────────────────────────────────────────
  const { data: tasksData, isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks', 'project', id],
    queryFn: () => taskService.getTasks({ projectId: [id] } as any),
    enabled: !!id,
  });
  const tasks: Task[] = (tasksData as any)?.tasks ?? (Array.isArray(tasksData) ? tasksData as Task[] : []);

  const [taskCreateOpen, setTaskCreateOpen] = useState(false);
  const [taskEditTarget, setTaskEditTarget] = useState<Task | null>(null);
  const [taskDeleteTarget, setTaskDeleteTarget] = useState<Task | null>(null);
  const [tTitle, setTTitle] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tPriority, setTPriority] = useState<'low'|'medium'|'high'|'urgent'>('medium');
  const [tDue, setTDue] = useState('');
  const [tStatus, setTStatus] = useState<Task['status']>('pending');

  const resetTaskForm = () => { setTTitle(''); setTDesc(''); setTPriority('medium'); setTDue(''); setTStatus('pending'); };

  const createTaskMutation = useMutation({
    mutationFn: (d: CreateTaskData) => taskService.createTask(d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', 'project', id] });
      toast({ title: 'Tâche créée' });
      setTaskCreateOpen(false);
      resetTaskForm();
    },
    onError: (e: any) => toast({ title: 'Erreur', description: e?.message, variant: 'destructive' }),
  });
  const updateTaskMutation = useMutation({
    mutationFn: ({ tid, patch }: { tid: string; patch: Partial<Task> }) => taskService.updateTask(tid, patch as any),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', 'project', id] });
      toast({ title: 'Tâche mise à jour' });
      setTaskEditTarget(null);
    },
    onError: (e: any) => toast({ title: 'Erreur', description: e?.message, variant: 'destructive' }),
  });
  const deleteTaskMutation = useMutation({
    mutationFn: (tid: string) => taskService.deleteTask(tid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', 'project', id] });
      toast({ title: 'Tâche supprimée' });
      setTaskDeleteTarget(null);
    },
    onError: (e: any) => toast({ title: 'Erreur', description: e?.message, variant: 'destructive' }),
  });

  const openEditTask = (t: Task) => {
    setTaskEditTarget(t);
    setTTitle(t.title);
    setTDesc(t.description || '');
    setTPriority(t.priority);
    setTDue(t.dueDate ? t.dueDate.slice(0, 10) : '');
    setTStatus(t.status);
  };

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editStatus, setEditStatus] = useState<Project['status']>('active');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editAgencies, setEditAgencies] = useState('');
  const [editReferenceCode, setEditReferenceCode] = useState('');
  const [editMissionType, setEditMissionType] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editDrap, setEditDrap] = useState('');
  const [editEstablishment, setEditEstablishment] = useState('');
  const [editEstablishmentType, setEditEstablishmentType] = useState('');
  const [editEstablishmentCapacity, setEditEstablishmentCapacity] = useState('');
  const [editLegalBasis, setEditLegalBasis] = useState('');

  // Filters state
  const [fltAgency, setFltAgency] = useState<string>('');
  const [fltFrom, setFltFrom] = useState<string>('');
  const [fltTo, setFltTo] = useState<string>('');
  const [fltService, setFltService] = useState<string>('');

  // Summary via API (depends on filters)
  const { data: summaryData } = useQuery<ProjectSummary>({
    queryKey: ['project-summary', id, fltAgency, fltFrom, fltTo, fltService],
    queryFn: () => projectService.getProjectSummary(id, { agency: fltAgency || undefined, from: fltFrom || undefined, to: fltTo || undefined, service: fltService || undefined }),
    enabled: !!id,
  });

  const summary = useMemo(() => {
    if (summaryData) return summaryData;
    // Fallback from raw project data if summary not available
    const p = data as Project | undefined;
    const initial = p?.quotasInitial || {};
    const actuals = p?.quotasActuals || {};
    const labels = Array.from(new Set([...Object.keys(initial), ...Object.keys(actuals)]));
    const rows: ProjectQuotaRow[] = labels.map(label => {
      const target = Number(initial[label] || 0);
      const actual = Number(actuals[label] || 0);
      const raf = target - actual;
      return { label, target, actual, raf };
    }).sort((a,b) => a.label.localeCompare(b.label));
    const totals = rows.reduce((acc, r) => ({ target: acc.target + r.target, actual: acc.actual + r.actual, raf: acc.raf + r.raf }), { target: 0, actual: 0, raf: 0 });
    const exceeded = rows.filter(r => r.actual > r.target).map(r => r.label);
    return { rows, totals, exceeded } as ProjectSummary;
  }, [summaryData, data]);

  const metaMap = useMemo(() => {
    const map: Record<string, { socialGroup?: string; socialCategory?: string; target?: number }> = {};
    (data?.quotasMeta || []).forEach(m => { map[m.label] = { socialGroup: m.socialGroup, socialCategory: m.socialCategory, target: m.target }; });
    return map;
  }, [data?.quotasMeta]);

  useEffect(() => {
    if (data) {
      setEditName(data.name || '');
      setEditStatus(data.status);
      setEditStart(data.startDate || '');
      setEditEnd(data.endDate || '');
      setEditAgencies((data.agencies || []).join(', '));
      setEditReferenceCode(data.referenceCode || '');
      setEditMissionType(data.missionType || '');
      setEditPriority(data.priority || '');
      setEditDrap(data.drap || '');
      setEditEstablishment(data.establishment || '');
      setEditEstablishmentType(data.establishmentType || '');
      setEditEstablishmentCapacity(data.establishmentCapacity || '');
      setEditLegalBasis(data.legalBasis || '');
    }
    const p = data as Project | undefined;
    if (!p) return;
    const notifyOnce = (key: string, title: string, description: string) => {
      const k = `${key}-${p.id}`;
      if (localStorage.getItem(k)) return;
      toast({ title, description });
      try {
        if (p.managerId) {
          createNotificationsForUsers([p.managerId], title, `${description} (Mission: ${p.name})`);
        }
      } catch {}
      localStorage.setItem(k, '1');
    };
    if (summary.exceeded.length) notifyOnce('quota-exceeded', 'Quota dépassé', summary.exceeded.join(', '));
    if (p.endDate && new Date(p.endDate) < new Date()) notifyOnce('project-ended', 'Date de clôture dépassée', 'La date de clôture prévisionnelle de la mission est passée.');
  }, [data, summary.exceeded]);

  if (isLoading) return <div className="text-sm text-muted-foreground">Chargement…</div>;
  if (error || !data) return <div className="text-sm text-red-600">Mission introuvable.</div>;

  const priorityIcon = (p: Task['priority']) => {
    if (p === 'urgent') return <AlertTriangle className="h-3.5 w-3.5 text-red-500" />;
    if (p === 'high') return <AlertTriangle className="h-3.5 w-3.5 text-orange-500" />;
    if (p === 'medium') return <Clock3 className="h-3.5 w-3.5 text-yellow-500" />;
    return <Circle className="h-3.5 w-3.5 text-muted-foreground" />;
  };
  const statusBadge = (s: Task['status']) => {
    const map: Record<Task['status'], { label: string; cls: string }> = {
      pending:     { label: 'En attente',    cls: 'bg-gray-100 text-gray-700' },
      in_progress: { label: 'En cours',      cls: 'bg-blue-100 text-blue-700' },
      completed:   { label: 'Terminée',      cls: 'bg-emerald-100 text-emerald-700' },
      cancelled:   { label: 'Annulée',       cls: 'bg-red-100 text-red-600' },
    };
    const m = map[s] ?? map.pending;
    return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${m.cls}`}>{m.label}</span>;
  };

  return (
    <>
    {/* ── Delete project confirmation dialog ──────────────────────────────── */}
    <Dialog open={deleteProjectOpen} onOpenChange={setDeleteProjectOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Supprimer la mission ?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Cette action est irréversible. La mission <span className="font-semibold">{data?.name}</span> et toutes ses tâches associées seront définitivement supprimées.
        </p>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => setDeleteProjectOpen(false)}>Annuler</Button>
          <Button
            variant="destructive"
            disabled={deleteProjectMutation.isPending}
            onClick={() => deleteProjectMutation.mutate()}
          >
            {deleteProjectMutation.isPending ? 'Suppression…' : 'Supprimer définitivement'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* ── Create task dialog ───────────────────────────────────────────────── */}
    <Dialog open={taskCreateOpen} onOpenChange={(o) => { setTaskCreateOpen(o); if (!o) resetTaskForm(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Nouvelle tâche</DialogTitle></DialogHeader>
        <div className="space-y-3 py-1">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Titre *</label>
            <Input value={tTitle} onChange={(e) => setTTitle(e.target.value)} placeholder="Titre de la tâche" className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <Textarea value={tDesc} onChange={(e) => setTDesc(e.target.value)} placeholder="Description…" className="mt-1 resize-none" rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Priorité</label>
              <Select value={tPriority} onValueChange={(v) => setTPriority(v as any)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Faible</SelectItem>
                  <SelectItem value="medium">Normale</SelectItem>
                  <SelectItem value="high">Haute</SelectItem>
                  <SelectItem value="urgent">Urgente</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Échéance</label>
              <Input type="date" value={tDue} onChange={(e) => setTDue(e.target.value)} className="mt-1" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setTaskCreateOpen(false); resetTaskForm(); }}>Annuler</Button>
          <Button
            disabled={!tTitle.trim() || createTaskMutation.isPending}
            onClick={() => createTaskMutation.mutate({ title: tTitle.trim(), description: tDesc, priority: tPriority, dueDate: tDue || undefined, projectId: id })}
          >
            {createTaskMutation.isPending ? 'Création…' : 'Créer la tâche'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* ── Edit task dialog ─────────────────────────────────────────────────── */}
    <Dialog open={!!taskEditTarget} onOpenChange={(o) => { if (!o) { setTaskEditTarget(null); resetTaskForm(); } }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Modifier la tâche</DialogTitle></DialogHeader>
        <div className="space-y-3 py-1">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Titre *</label>
            <Input value={tTitle} onChange={(e) => setTTitle(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <Textarea value={tDesc} onChange={(e) => setTDesc(e.target.value)} className="mt-1 resize-none" rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Priorité</label>
              <Select value={tPriority} onValueChange={(v) => setTPriority(v as any)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Faible</SelectItem>
                  <SelectItem value="medium">Normale</SelectItem>
                  <SelectItem value="high">Haute</SelectItem>
                  <SelectItem value="urgent">Urgente</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Statut</label>
              <Select value={tStatus} onValueChange={(v) => setTStatus(v as any)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="in_progress">En cours</SelectItem>
                  <SelectItem value="completed">Terminée</SelectItem>
                  <SelectItem value="cancelled">Annulée</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Échéance</label>
            <Input type="date" value={tDue} onChange={(e) => setTDue(e.target.value)} className="mt-1" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setTaskEditTarget(null); resetTaskForm(); }}>Annuler</Button>
          <Button
            disabled={!tTitle.trim() || updateTaskMutation.isPending}
            onClick={() => taskEditTarget && updateTaskMutation.mutate({ tid: taskEditTarget.id, patch: { title: tTitle.trim(), description: tDesc, priority: tPriority, status: tStatus, dueDate: tDue || undefined } })}
          >
            {updateTaskMutation.isPending ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* ── Delete task confirmation ─────────────────────────────────────────── */}
    <Dialog open={!!taskDeleteTarget} onOpenChange={(o) => { if (!o) setTaskDeleteTarget(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Supprimer la tâche ?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">
          La tâche <span className="font-semibold">"{taskDeleteTarget?.title}"</span> sera définitivement supprimée.
        </p>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => setTaskDeleteTarget(null)}>Annuler</Button>
          <Button variant="destructive" disabled={deleteTaskMutation.isPending}
            onClick={() => taskDeleteTarget && deleteTaskMutation.mutate(taskDeleteTarget.id)}>
            {deleteTaskMutation.isPending ? 'Suppression…' : 'Supprimer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <div className="space-y-6">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-start justify-between gap-3 flex-wrap"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2.5">
            <FolderKanban className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 flex-wrap">
              {data.name}
              {data.approved
                ? <Badge className="bg-emerald-600 text-white">Approuvé</Badge>
                : <Badge variant="secondary">En attente de validation</Badge>}
            </h1>
            {data.drap && <p className="text-sm text-muted-foreground mt-0.5">{data.drap}{data.establishment ? ` · ${data.establishment}` : ''}</p>}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="ghost" size="sm" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate('/projects'); }}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Retour
          </Button>
          <Link to="/projects"><Button variant="outline" size="sm">Liste missions</Button></Link>
          {isAdmin && (
            <Button variant="destructive" size="sm" onClick={() => setDeleteProjectOpen(true)}>
              <Trash2 className="h-3.5 w-3.5 mr-1" /> Supprimer
            </Button>
          )}
        </div>
      </motion.div>

      {/* ── Tabs ────────────────────────────────────────────────────────────── */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="apercu" className="gap-1.5"><FolderKanban className="h-3.5 w-3.5" />Aperçu</TabsTrigger>
          <TabsTrigger value="taches" className="gap-1.5"><ClipboardList className="h-3.5 w-3.5" />Tâches {tasks.length > 0 && <span className="ml-1 rounded-full bg-primary/20 px-1.5 text-[10px] font-semibold text-primary">{tasks.length}</span>}</TabsTrigger>
          <TabsTrigger value="quotas" className="gap-1.5"><BarChart3 className="h-3.5 w-3.5" />Quotas</TabsTrigger>
          <TabsTrigger value="workflow" className="gap-1.5"><Settings2 className="h-3.5 w-3.5" />Workflow</TabsTrigger>
        </TabsList>

        {/* ── Onglet Aperçu ─────────────────────────────────────────────────── */}
        <TabsContent value="apercu" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Informations mission</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div><span className="text-muted-foreground">Référence:</span> {data.referenceCode || '—'}</div>
              <div><span className="text-muted-foreground">Type:</span> {DGAP_MISSION_TYPES.find(m => m.value === data.missionType)?.label || data.missionType || '—'}</div>
              <div><span className="text-muted-foreground">Priorité:</span> {data.priority || '—'}</div>
              <div><span className="text-muted-foreground">DRAP:</span> {DRAP_LIST.find(d => d.code === data.drap)?.label || data.drap || '—'}</div>
              <div><span className="text-muted-foreground">Établissement:</span> {data.establishment || '—'}</div>
              <div><span className="text-muted-foreground">Typologie établissement:</span> {ESTABLISHMENT_TYPE_OPTIONS.find(e => e.value === data.establishmentType)?.label || data.establishmentType || '—'}</div>
              <div><span className="text-muted-foreground">Capacité établissement:</span> {ESTABLISHMENT_CAPACITY_OPTIONS.find(e => e.value === data.establishmentCapacity)?.label || data.establishmentCapacity || '—'}</div>
              <div><span className="text-muted-foreground">Axe opérationnel:</span> {DGAP_OPERATIONAL_AXES.find(a => a.value === data.operationalAxis)?.label || data.operationalAxis || '—'}</div>
              <div><span className="text-muted-foreground">Base légale:</span> {data.legalBasis || '—'}</div>
              <div><span className="text-muted-foreground">Commanditaire:</span> {data.client || '—'}</div>
              <div><span className="text-muted-foreground">Statut:</span> {data.status}</div>
              <div><span className="text-muted-foreground">Dates:</span> {data.startDate} {data.endDate ? `→ ${data.endDate}` : ''}</div>
              <div><span className="text-muted-foreground">Confidentialité:</span> {data.isPrivate ? 'Privé' : 'Standard'}</div>
              <div><span className="text-muted-foreground">Agences:</span> {(data.agencies || []).join(', ') || '—'}</div>
              <div><span className="text-muted-foreground">Créé le:</span> {formatDateTime(data.createdAt)}</div>
              <div><span className="text-muted-foreground">Modifié le:</span> {formatDateTime(data.updatedAt)}</div>
              <div className="text-xs text-muted-foreground pt-2">
                Astuce: utilisez les filtres Agence et Période pour affiner la vue opérationnelle.
              </div>
            </CardContent>
          </Card>

          {canEdit && (
            <Card>
              <CardHeader>
                <CardTitle>Modifier mission</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {!editing ? (
                  <Button onClick={() => setEditing(true)}>Modifier mission</Button>
                ) : (
                  <>
                    <div className="grid gap-3 md:grid-cols-3">
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Référence</div>
                        <Input value={editReferenceCode} onChange={(e) => setEditReferenceCode(e.target.value)} />
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Type</div>
                        <Input value={editMissionType} onChange={(e) => setEditMissionType(e.target.value)} placeholder="Ex: surveillance" />
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Priorité</div>
                        <Input value={editPriority} onChange={(e) => setEditPriority(e.target.value)} placeholder="Ex: urgente" />
                      </div>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">DRAP</div>
                        <Input value={editDrap} onChange={(e) => setEditDrap(e.target.value)} />
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Établissement</div>
                        <Input value={editEstablishment} onChange={(e) => setEditEstablishment(e.target.value)} />
                      </div>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Typologie établissement</div>
                        <Select value={(editEstablishmentType || '__none__') as any} onValueChange={(v) => setEditEstablishmentType(v === '__none__' ? '' : v)}>
                          <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">— Non renseigné —</SelectItem>
                            {ESTABLISHMENT_TYPE_OPTIONS.map((e) => (
                              <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Capacité établissement</div>
                        <Select value={(editEstablishmentCapacity || '__none__') as any} onValueChange={(v) => setEditEstablishmentCapacity(v === '__none__' ? '' : v)}>
                          <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">— Non renseigné —</SelectItem>
                            {ESTABLISHMENT_CAPACITY_OPTIONS.map((e) => (
                              <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Nom</div>
                      <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Base légale</div>
                      <Input value={editLegalBasis} onChange={(e) => setEditLegalBasis(e.target.value)} />
                    </div>
                    <div className="grid gap-3 md:grid-cols-3">
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Statut</div>
                        <Select value={editStatus} onValueChange={(v) => setEditStatus(v as Project['status'])}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active">Actif</SelectItem>
                            <SelectItem value="on_hold">En pause</SelectItem>
                            <SelectItem value="archived">Archivé</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Date début</div>
                        <Input type="date" value={editStart} onChange={(e) => setEditStart(e.target.value)} />
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Date fin</div>
                        <Input type="date" value={editEnd} onChange={(e) => setEditEnd(e.target.value)} />
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Agences (séparées par virgules)</div>
                      <Input value={editAgencies} onChange={(e) => setEditAgencies(e.target.value)} placeholder="Ex: Dakar, Thiès" />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={async () => {
                        const agencies = editAgencies.split(',').map(s => s.trim()).filter(Boolean);
                        await projectService.updateProject(data.id, {
                          name: editName,
                          status: editStatus,
                          startDate: editStart,
                          endDate: editEnd || undefined,
                          agencies,
                          referenceCode: editReferenceCode.trim() || undefined,
                          missionType: editMissionType.trim() || undefined,
                          priority: editPriority.trim() || undefined,
                          drap: editDrap.trim() || undefined,
                          establishment: editEstablishment.trim() || undefined,
                          establishmentType: editEstablishmentType || undefined,
                          establishmentCapacity: editEstablishmentCapacity || undefined,
                          legalBasis: editLegalBasis.trim() || undefined,
                        });
                        await refetch();
                        setEditing(false);
                        toast({ title: 'Mission modifiée' });
                      }}>Enregistrer</Button>
                      <Button variant="outline" onClick={() => setEditing(false)}>Annuler</Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ── Onglet Tâches ─────────────────────────────────────────────────── */}
        <TabsContent value="taches" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base">Tâches de la mission</CardTitle>
              {canEdit && (
                <Button size="sm" onClick={() => setTaskCreateOpen(true)}>
                  <Plus className="h-3.5 w-3.5 mr-1" /> Nouvelle tâche
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {tasksLoading ? (
                <div className="text-sm text-muted-foreground py-4 text-center">Chargement des tâches…</div>
              ) : tasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
                  <ClipboardList className="h-10 w-10 text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">Aucune tâche pour cette mission.</p>
                  {canEdit && (
                    <Button size="sm" variant="outline" onClick={() => setTaskCreateOpen(true)}>
                      <Plus className="h-3.5 w-3.5 mr-1" /> Créer la première tâche
                    </Button>
                  )}
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  <div className="space-y-2">
                    {tasks.map((t, i) => (
                      <motion.div
                        key={t.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.22, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                        className="flex items-start gap-3 rounded-lg border bg-card p-3 hover:bg-muted/40 transition-colors group"
                      >
                        {/* Status toggle */}
                        <button
                          className="mt-0.5 flex-shrink-0 focus:outline-none"
                          title={t.status === 'completed' ? 'Marquer en attente' : 'Marquer terminée'}
                          onClick={() => updateTaskMutation.mutate({ tid: t.id, patch: { status: t.status === 'completed' ? 'pending' : 'completed' } })}
                        >
                          {t.status === 'completed'
                            ? <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                            : <Circle className="h-5 w-5 text-muted-foreground hover:text-primary transition-colors" />}
                        </button>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium leading-snug ${t.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>
                            {t.title}
                          </p>
                          {t.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">{t.description}</p>
                          )}
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            <span className="flex items-center gap-1">{priorityIcon(t.priority)}<span className="text-[11px] text-muted-foreground capitalize">{t.priority}</span></span>
                            {statusBadge(t.status)}
                            {t.dueDate && (
                              <span className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                                <Clock3 className="h-3 w-3" />{new Date(t.dueDate).toLocaleDateString('fr-FR')}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        {canEdit && (
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditTask(t)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => setTaskDeleteTarget(t)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </AnimatePresence>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Onglet Quotas ─────────────────────────────────────────────────── */}
        <TabsContent value="quotas" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Filtres</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-3">
              <div>
                <div className="text-xs text-muted-foreground mb-1">Agence</div>
                <Select value={(fltAgency || '__all__') as any} onValueChange={(v) => setFltAgency(v === '__all__' ? '' : v)}>
                  <SelectTrigger><SelectValue placeholder="Toutes" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Toutes</SelectItem>
                    {(data.agencies || []).map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Période</div>
                <div className="flex gap-2">
                  <Input type="date" className="w-full" value={fltFrom} onChange={(e) => setFltFrom(e.target.value)} />
                  <Input type="date" className="w-full" value={fltTo} onChange={(e) => setFltTo(e.target.value)} />
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Service</div>
                <Select value={(fltService || '__all__') as any} onValueChange={(v) => setFltService(v === '__all__' ? '' : v)}>
                  <SelectTrigger><SelectValue placeholder="Tous" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Tous</SelectItem>
                    <SelectItem value="operations">Opérations</SelectItem>
                    <SelectItem value="statistiques">Statistiques</SelectItem>
                    <SelectItem value="coordination">Coordination</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-3">
                <p className="text-xs text-muted-foreground">Ces filtres ajustent la synthèse ci‑dessous. Sans sélection, les totaux globaux de la mission sont affichés.</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Suivi opérationnel</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {summary.rows.length === 0 ? (
                <div className="text-sm text-muted-foreground">Aucun quota défini. Utilisez « Ajouter quota » pour commencer.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Libellé</TableHead>
                      <TableHead className="text-right">Quota</TableHead>
                      <TableHead className="text-right">Réalisation</TableHead>
                      <TableHead className="text-right">RAF</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.rows.map(r => {
                      const ratio = r.target === 0 ? 0 : r.actual / r.target;
                      const color = r.actual > r.target ? 'text-red-600' : ratio >= 0.8 ? 'text-orange-600' : 'text-emerald-600';
                      const meta = metaMap[r.label];
                      return (
                        <TableRow key={r.label}>
                          <TableCell>
                            <div className="font-medium">{r.label}</div>
                            {meta && (meta.socialGroup || meta.socialCategory) ? (
                              <div className="text-[11px] text-muted-foreground">
                                {meta.socialGroup ? `Groupe: ${meta.socialGroup}` : ''}
                                {meta.socialGroup && meta.socialCategory ? ' • ' : ''}
                                {meta.socialCategory ? `Catégorie: ${meta.socialCategory}` : ''}
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-right">{r.target}</TableCell>
                          <TableCell className={`text-right ${color}`}>{r.actual}</TableCell>
                          <TableCell className={`text-right ${r.raf < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{r.raf}</TableCell>
                        </TableRow>
                      );
                    })}
                    <TableRow>
                      <TableCell className="font-semibold">TOTAL</TableCell>
                      <TableCell className="text-right font-semibold">{summary.totals.target}</TableCell>
                      <TableCell className={`text-right font-semibold ${summary.totals.actual > summary.totals.target ? 'text-red-700' : 'text-emerald-700'}`}>{summary.totals.actual}</TableCell>
                      <TableCell className={`text-right font-semibold ${summary.totals.raf < 0 ? 'text-red-700' : 'text-emerald-700'}`}>{summary.totals.raf}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              )}

              {summary.rows.length > 0 && (
                <div className="text-xs text-muted-foreground space-y-1">
                  <div>• <span className="font-medium">Quota</span> = objectif à atteindre</div>
                  <div>• <span className="font-medium">Réalisation</span> = interviews réalisées</div>
                  <div>• <span className="font-medium">RAF</span> = Reste À Faire (Quota − Réalisation). <span className="text-red-600">Négatif = dépassement</span></div>
                  <div>• Couleurs: <span className="text-emerald-600">vert</span> = OK, <span className="text-orange-600">orange</span> = proche, <span className="text-red-600">rouge</span> = dépassé</div>
                </div>
              )}

              {summary.rows.length > 0 && (
                <>
                  <p className="text-xs text-muted-foreground">Mini‑graphique: vert = Quota, bleu = Réalisation</p>
                  <div className="space-y-2">
                    {summary.rows.map(r => {
                      const max = Math.max(r.target, r.actual, 1);
                      const tw = `${Math.round((r.target / max) * 100)}%`;
                      const aw = `${Math.round((r.actual / max) * 100)}%`;
                      return (
                        <div key={`bar-${r.label}`} className="text-xs">
                          <div className="mb-1 flex justify-between"><span className="font-medium">{r.label}</span><span>Q:{r.target} / R:{r.actual}</span></div>
                          <div className="h-3 bg-muted rounded relative overflow-hidden">
                            <div className="absolute left-0 top-0 h-3 bg-emerald-500/70" style={{ width: tw }} />
                            <div className="absolute left-0 top-0 h-3 bg-primary/70" style={{ width: aw }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                {canEdit && (
                  <>
                    <AddQuotaInline onAdded={async (label, target, socialGroup, socialCategory) => {
                      const quotasInitial = { ...(data.quotasInitial || {}) };
                      quotasInitial[label] = target;
                      const quotasMeta = Array.isArray(data.quotasMeta) ? data.quotasMeta.filter(m => m.label !== label) : [];
                      quotasMeta.push({ label, target, socialGroup, socialCategory });
                      await projectService.updateProject(data.id, { quotasInitial, quotasMeta });
                      await refetch();
                      toast({ title: 'Quota ajouté', description: `${label}: ${target}` });
                    }} />
                    <Link to={`/projects/new`}><Button variant="secondary">Nouvelle importation</Button></Link>
                  </>
                )}
                <Button variant="outline" onClick={() => exportCsv(data, summary.rows)}>Exporter CSV</Button>
                <Button variant="outline" onClick={() => exportPdf(summary.rows)}>Exporter PDF</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Onglet Workflow ───────────────────────────────────────────────── */}
        <TabsContent value="workflow" className="space-y-4 mt-4">
          {(isAdmin || canApprove || canHoldClose) && (
            <Card>
              <CardHeader>
                <CardTitle>Workflow mission</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border p-3 space-y-1 text-sm">
                    <div className="font-medium">État</div>
                    <div><span className="text-muted-foreground">Soumission:</span> {data.submittedAt ? formatDateTime(data.submittedAt) : '—'}</div>
                    <div><span className="text-muted-foreground">Validation:</span> {data.validatedAt ? formatDateTime(data.validatedAt) : '—'}</div>
                    <div><span className="text-muted-foreground">Clôture:</span> {data.closedAt ? formatDateTime(data.closedAt) : '—'}</div>
                    <div><span className="text-muted-foreground">Statut:</span> {data.status}</div>
                  </div>

                  <div className="rounded-lg border p-3 space-y-2">
                    <div className="text-sm font-medium">Actions</div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        disabled={!!data.submittedAt}
                        onClick={async () => {
                          try {
                            await projectService.submitProject(data.id);
                            toast({ title: 'Mission soumise' });
                            await refetch();
                          } catch (e: any) {
                            toast({ title: 'Erreur', description: e?.message || 'Soumission impossible', variant: 'destructive' });
                          }
                        }}
                      >
                        Soumettre
                      </Button>

                      {canApprove && (
                        <Button
                          disabled={!!data.approved}
                          onClick={async () => {
                            try {
                              await projectService.approveProject(data.id);
                              toast({ title: 'Mission validée' });
                              await refetch();
                            } catch (e: any) {
                              toast({ title: 'Erreur', description: e?.message || 'Validation impossible', variant: 'destructive' });
                            }
                          }}
                        >
                          Valider
                        </Button>
                      )}

                      {canHoldClose && (
                        <Button
                          variant="outline"
                          disabled={data.status === 'on_hold' || data.status === 'archived'}
                          onClick={async () => {
                            try {
                              await projectService.holdProject(data.id);
                              toast({ title: 'Mission mise en pause' });
                              await refetch();
                            } catch (e: any) {
                              toast({ title: 'Erreur', description: e?.message || 'Action impossible', variant: 'destructive' });
                            }
                          }}
                        >
                          Mettre en pause
                        </Button>
                      )}

                      {canHoldClose && (
                        <Button
                          variant="outline"
                          disabled={!!data.closedAt}
                          onClick={async () => {
                            try {
                              await projectService.closeProject(data.id);
                              toast({ title: 'Mission clôturée' });
                              await refetch();
                            } catch (e: any) {
                              toast({ title: 'Erreur', description: e?.message || 'Clôture impossible', variant: 'destructive' });
                            }
                          }}
                        >
                          Clôturer
                        </Button>
                      )}

                      {canApprove && (
                        <Button
                          variant="destructive"
                          disabled={data.status === 'archived'}
                          onClick={async () => {
                            if (!confirm('Archiver cette mission ?')) return;
                            try {
                              await projectService.archiveProject(data.id);
                              toast({ title: 'Mission archivée' });
                              await refetch();
                            } catch (e: any) {
                              toast({ title: 'Erreur', description: e?.message || 'Archivage impossible', variant: 'destructive' });
                            }
                          }}
                        >
                          Archiver
                        </Button>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Les boutons apparaissent selon vos habilitations. Chaque action est tracée côté serveur.
                    </div>
                  </div>
                </div>

                {isAdmin && <AssignTASection project={data} onChanged={refetch} />}
              </CardContent>
            </Card>
          )}
        </TabsContent>

      </Tabs>
    </div>
  </>
  );
};

export default ProjectDetail;

const AssignTASection = ({ project, onChanged }: { project: Project; onChanged: () => Promise<any> | void }) => {
  const { user } = useAuth();
  const isAdmin = !!user && ADMIN_UI_ROLES.includes(String(user.role || ''));
  const { data: allUsers } = useQuery({ queryKey: ['assignable-users-project-detail'], queryFn: () => userService.getAssignableUsers() });
  const taList = useMemo(() => (allUsers || []).filter((u: any) => DGAP_SUPERVISION_ROLES.includes(String(u.role || ''))), [allUsers]);
  const [selected, setSelected] = useState<string[]>([]);

  if (!isAdmin) return null;

  return (
    <div className="space-y-3">
      <div className="font-medium">Assigner des agents opérationnels à la mission</div>
      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
        {taList.map((u: any) => {
          const checked = (project.assignedTAs || []).includes(u.id) || selected.includes(u.id);
          return (
            <label key={u.id} className="flex items-center gap-2 text-sm border rounded px-2 py-1">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  if (e.target.checked) setSelected(prev => Array.from(new Set([...prev, u.id])));
                  else setSelected(prev => prev.filter(x => x !== u.id));
                }}
              />
              <span className="font-mono">{u.id}</span>
              <span className="truncate">{u.fullName}</span>
            </label>
          );
        })}
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setSelected([])}>Réinitialiser</Button>
        <Button onClick={async () => {
          try {
            const unique = selected.filter(id => !(project.assignedTAs || []).includes(id));
            for (const taId of unique) {
              await projectService.assignTA(project.id, taId, project.projectType);
            }
            toast({ title: 'Agents assignés', description: unique.length ? `${unique.length} agent(s) ajouté(s)` : 'Aucune modification' });
            setSelected([]);
            await onChanged();
          } catch (e: any) {
            toast({ title: 'Erreur', description: e?.message || 'Assignation impossible', variant: 'destructive' });
          }
        }}>Assigner</Button>
      </div>
      {(project.assignedTAs || []).length > 0 && (
        <div className="text-sm">
          <div className="mb-1 text-xs text-muted-foreground">Agents assignés :</div>
          <div className="flex flex-wrap gap-2">
            {(project.assignedTAs || []).map(id => (
              <div key={id} className="flex items-center gap-1 border rounded px-2 py-0.5">
                <span className="font-mono">{id}</span>
                <Button size="sm" variant="ghost" onClick={async () => {
                  try { await projectService.revokeTA(project.id, id); await onChanged(); } catch {}
                }}>Retirer</Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const AddQuotaInline = ({ onAdded }: { onAdded: (label: string, target: number, socialGroup?: string, socialCategory?: string) => Promise<void> }) => {
  const [label, setLabel] = useState('');
  const [target, setTarget] = useState<string>('');
  const [socialGroup, setSocialGroup] = useState<string>('__none__');
  const [socialCategory, setSocialCategory] = useState<string>('__none__');
  const { data: groups } = useQuery({ queryKey: ['catalog-social-groups'], queryFn: () => projectService.getSocialGroups() });
  const { data: categories } = useQuery({ queryKey: ['catalog-social-categories'], queryFn: () => projectService.getSocialCategories() });
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Input placeholder="Libellé" value={label} onChange={(e) => setLabel(e.target.value)} className="w-40" />
      <Input placeholder="Quota" type="number" min={0} value={target} onChange={(e) => setTarget(e.target.value)} className="w-28" />
      <Select value={(socialGroup || '__none__') as any} onValueChange={(v) => setSocialGroup(v)}>
        <SelectTrigger className="w-40"><SelectValue placeholder="Groupe social" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="__none__">Aucun</SelectItem>
          {(groups || []).map(g => (<SelectItem key={g} value={g}>{g}</SelectItem>))}
        </SelectContent>
      </Select>
      <Select value={(socialCategory || '__none__') as any} onValueChange={(v) => setSocialCategory(v)}>
        <SelectTrigger className="w-40"><SelectValue placeholder="Catégorie sociale" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="__none__">Aucune</SelectItem>
          {(categories || []).map(c => (<SelectItem key={c} value={c}>{c}</SelectItem>))}
        </SelectContent>
      </Select>
      <Button onClick={async () => {
        const t = Number(target);
        if (!label.trim() || Number.isNaN(t) || t < 0) return;
        await onAdded(
          label.trim(),
          t,
          socialGroup && socialGroup !== '__none__' ? socialGroup : undefined,
          socialCategory && socialCategory !== '__none__' ? socialCategory : undefined
        );
        setLabel(''); setTarget(''); setSocialGroup('__none__'); setSocialCategory('__none__');
      }}>Ajouter quota</Button>
    </div>
  );
};

function exportCsv(p: Project, rows: ProjectQuotaRow[]) {
  const header = 'Mission,Libellé,Quota,Réalisation,RAF\n';
  const lines = rows.map(r => [p.name, escapeCsv(r.label), r.target, r.actual, r.raf].join(','));
  const csv = header + lines.join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `suivi-quotas-${slugify(p.name)}.csv`; a.click();
  URL.revokeObjectURL(url);
}

function exportPdf(rows: ProjectQuotaRow[]) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Suivi quotas</title>
  <style>body{font-family:Arial, sans-serif;padding:16px} table{border-collapse:collapse;width:100%} th,td{border:1px solid #ccc;padding:6px 8px;text-align:right} th:first-child, td:first-child{text-align:left}</style>
  </head><body>
  <h2>Suivi quotas</h2>
  <table><thead><tr><th>Libellé</th><th>Quota</th><th>Réalisation</th><th>RAF</th></tr></thead><tbody>
  ${rows.map(r => `<tr><td>${escapeHtml(r.label)}</td><td>${r.target}</td><td>${r.actual}</td><td>${r.raf}</td></tr>`).join('')}
  </tbody></table>
  <script>window.print();</script>
  </body></html>`;
  const w = window.open('about:blank');
  if (!w) return;
  w.document.open();
  w.document.write(html);
  w.document.close();
}

function slugify(s: string) { return s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,''); }
function escapeCsv(s: string) { return '"' + String(s).replace(/"/g,'""') + '"'; }
function escapeHtml(s: string) { return String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c as keyof any] as string)); }
