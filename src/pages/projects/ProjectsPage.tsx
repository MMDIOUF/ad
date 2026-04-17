import { useEffect, useMemo, useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FolderKanban,
  Search,
  ShieldCheck,
  Plus,
  LayoutGrid,
  Table2,
  Clock,
  PlayCircle,
  PauseCircle,
  Archive,
  MoreHorizontal,
  Pencil,
  Trash2,
  ExternalLink,
  CalendarDays,
  Building2,
  MapPin,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';

import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { projectService } from '@/services/api/projectService';
import type { Project } from '@/types/project';
import { ALL_APP_ROLES, DGAP_MISSION_TYPES, DRAP_LIST } from '@/config/dgapReference';
import ProjectCreateEditModal from '@/components/projects/ProjectCreateEditModal';

/* ─── Types ─────────────────────────────────────────────────── */
type StatusFilter = 'all' | 'pending_validation' | 'in_execution' | 'on_hold' | 'archived';
type ViewMode = 'cards' | 'table';
type StatusKey = 'pending_validation' | 'in_execution' | 'on_hold' | 'archived';

/* ─── Status helpers ─────────────────────────────────────────── */
const normalizeStatus = (status: unknown) => String(status ?? '').trim().toLowerCase();

const getStatusKey = (p: Project): StatusKey => {
  if (normalizeStatus(p.status) === 'archived') return 'archived';
  if (normalizeStatus(p.status) === 'on_hold') return 'on_hold';
  if (!p.approved) return 'pending_validation';
  return 'in_execution';
};

interface StatusConfig {
  label: string;
  className: string;
  dotColor: string;
}

const STATUS_CONFIG: Record<StatusKey, StatusConfig> = {
  pending_validation: {
    label: 'En attente de validation',
    className: 'border-blue-300 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800',
    dotColor: 'bg-blue-500',
  },
  in_execution: {
    label: 'En exécution',
    className: 'border-green-300 bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300 dark:border-green-800',
    dotColor: 'bg-green-500',
  },
  on_hold: {
    label: 'En pause',
    className: 'border-orange-300 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-800',
    dotColor: 'bg-orange-500',
  },
  archived: {
    label: 'Archivée',
    className: 'border-slate-300 bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-700',
    dotColor: 'bg-slate-400',
  },
};

/* ─── Quota progress helper ──────────────────────────────────── */
const computeProgress = (p: Project): number | null => {
  if (!p.quotasInitial || !p.quotasActuals) return null;
  const total = Object.values(p.quotasInitial).reduce((a, b) => a + b, 0);
  const actual = Object.values(p.quotasActuals).reduce((a, b) => a + b, 0);
  if (total === 0) return null;
  return Math.min(100, Math.round((actual / total) * 100));
};

/* ─── DRAP label helper ──────────────────────────────────────── */
const getDrapLabel = (code: string | undefined) =>
  DRAP_LIST.find((d) => d.code === code)?.label ?? code ?? '—';

/* ─── Mission type label helper ──────────────────────────────── */
const getMissionTypeLabel = (value: string | undefined) =>
  DGAP_MISSION_TYPES.find((m) => m.value === value)?.label ?? value ?? '—';

/* ─── Animation variants ─────────────────────────────────────── */
const containerVariants = {
  show: { transition: { staggerChildren: 0.05 } },
};
const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.18 } },
};
const kpiVariants = {
  hidden: { opacity: 0, y: 12, scale: 0.97 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.35, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  }),
};

/* ─── KPI Card ───────────────────────────────────────────────── */
interface KpiProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  colorClass: string;
  index: number;
  active: boolean;
  onClick: () => void;
}
const KpiCard = ({ label, value, icon, colorClass, index, active, onClick }: KpiProps) => (
  <motion.div custom={index} variants={kpiVariants} initial="hidden" animate="show">
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-xl border bg-card shadow-sm p-3 transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? 'ring-2 ring-primary shadow-md' : ''}`}
    >
      <div className="flex items-center gap-2">
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${colorClass}`}>
          {icon}
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground leading-none mb-0.5">{label}</p>
          <p className="text-2xl font-bold leading-none">{value}</p>
        </div>
      </div>
    </button>
  </motion.div>
);

/* ─── Project Card ───────────────────────────────────────────── */
interface ProjectCardProps {
  project: Project;
  onEdit: (p: Project) => void;
  onDelete: (p: Project) => void;
}
const ProjectCard = ({ project: p, onEdit, onDelete }: ProjectCardProps) => {
  const statusKey = getStatusKey(p);
  const config = STATUS_CONFIG[statusKey];
  const progress = computeProgress(p);
  const drapLabel = getDrapLabel(p.drap);
  const missionLabel = getMissionTypeLabel(p.missionType);

  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="show"
      exit="exit"
      layout
    >
      <Card className="group rounded-xl border bg-card shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
        <CardContent className="p-4 space-y-3">
          {/* Top row */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <FolderKanban className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm leading-tight truncate">{p.name}</p>
                {p.referenceCode && (
                  <p className="text-[11px] text-muted-foreground">{p.referenceCode}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Badge variant="outline" className={`text-[11px] px-2 py-0.5 ${config.className}`}>
                <span className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${config.dotColor}`} />
                {config.label}
              </Badge>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                    <span className="sr-only">Actions</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link to={`/projects/${p.id}`} className="flex items-center gap-2">
                      <ExternalLink className="h-4 w-4" />
                      Ouvrir
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onEdit(p)} className="flex items-center gap-2">
                    <Pencil className="h-4 w-4" />
                    Modifier
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onDelete(p)}
                    className="flex items-center gap-2 text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                    Supprimer
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Meta info */}
          <div className="space-y-1.5 text-xs text-muted-foreground">
            {(p.drap || p.establishment) && (
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">
                  {[drapLabel, p.establishment].filter(Boolean).join(' · ')}
                </span>
              </div>
            )}
            {p.missionType && (
              <div className="flex items-center gap-1.5">
                <Building2 className="h-3 w-3 shrink-0" />
                <span className="truncate">{missionLabel}</span>
              </div>
            )}
            {(p.startDate || p.endDate) && (
              <div className="flex items-center gap-1.5">
                <CalendarDays className="h-3 w-3 shrink-0" />
                <span>
                  {p.startDate}
                  {p.endDate ? ` → ${p.endDate}` : ''}
                </span>
              </div>
            )}
          </div>

          {/* Quota progress */}
          {progress !== null && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Progression quotas</span>
                <span className="font-medium">{progress}%</span>
              </div>
              <Progress value={progress} className="h-1.5" />
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

/* ─── Main Page ──────────────────────────────────────────────── */
const ProjectsPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.getProjects(),
  });

  useEffect(() => {
    refetch().catch(() => {});
  }, [refetch]);

  const canCreate = ALL_APP_ROLES.includes((user?.role ?? '') as string);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');

  /* Modal states */
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | undefined>(undefined);

  /* Delete states */
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  /* Stats */
  const projectStats = useMemo(() => {
    const rows = data ?? [];
    return {
      total: rows.length,
      pendingValidation: rows.filter((p) => getStatusKey(p) === 'pending_validation').length,
      inExecution: rows.filter((p) => getStatusKey(p) === 'in_execution').length,
      onHold: rows.filter((p) => getStatusKey(p) === 'on_hold').length,
      archived: rows.filter((p) => getStatusKey(p) === 'archived').length,
    };
  }, [data]);

  /* Filtered list */
  const filteredProjects = useMemo(() => {
    const rows = data ?? [];
    return rows.filter((p) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.client ?? '').toLowerCase().includes(q) ||
        (p.establishment ?? '').toLowerCase().includes(q) ||
        (p.referenceCode ?? '').toLowerCase().includes(q) ||
        (Array.isArray(p.agencies) ? p.agencies.join(' ').toLowerCase().includes(q) : false);
      const matchStatus = statusFilter === 'all' || getStatusKey(p) === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [data, searchQuery, statusFilter]);

  /* Handlers */
  const openCreate = useCallback(() => {
    setEditingProject(undefined);
    setModalOpen(true);
  }, []);

  const openEdit = useCallback((p: Project) => {
    setEditingProject(p);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingProject(undefined);
  }, []);

  const handleModalSuccess = useCallback((p: Project) => {
    queryClient.invalidateQueries({ queryKey: ['projects'] });
    toast({
      title: editingProject ? 'Mission mise à jour' : 'Mission créée',
      description: p.name,
    });
  }, [editingProject, queryClient, toast]);

  /* Delete mutation */
  const deleteMutation = useMutation({
    mutationFn: (id: string) => projectService.deleteProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({ title: 'Mission supprimée', description: deleteTarget?.name });
      setDeleteTarget(null);
    },
    onError: () => {
      toast({ title: 'Erreur', description: 'Impossible de supprimer la mission.', variant: 'destructive' });
    },
  });

  const confirmDelete = () => {
    if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
  };

  /* KPI toggle */
  const handleKpiClick = (key: StatusFilter) => {
    setStatusFilter((prev) => (prev === key ? 'all' : key));
  };

  const filterChips: { key: StatusFilter; label: string }[] = [
    { key: 'all', label: 'Toutes' },
    { key: 'pending_validation', label: 'À valider' },
    { key: 'in_execution', label: 'En exécution' },
    { key: 'on_hold', label: 'En pause' },
    { key: 'archived', label: 'Archivées' },
  ];

  /* ─── Render ─────────────────────────────────────────────── */
  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-xl border bg-card p-4 md:p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <FolderKanban className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Pilotage des missions</h1>
              <p className="text-sm text-muted-foreground">
                Suivi des missions, circuit de validation, exécution et traçabilité — DGAP.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              DGAP — Coordination des missions
            </div>
            {canCreate && (
              <Button onClick={openCreate} size="sm" className="gap-1.5">
                <Plus className="h-4 w-4" />
                Nouvelle mission
              </Button>
            )}
          </div>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <KpiCard
            index={0}
            label="Total"
            value={projectStats.total}
            icon={<FolderKanban className="h-4 w-4 text-primary" />}
            colorClass="bg-primary/10"
            active={statusFilter === 'all'}
            onClick={() => handleKpiClick('all')}
          />
          <KpiCard
            index={1}
            label="À valider"
            value={projectStats.pendingValidation}
            icon={<Clock className="h-4 w-4 text-blue-600" />}
            colorClass="bg-blue-100 dark:bg-blue-950"
            active={statusFilter === 'pending_validation'}
            onClick={() => handleKpiClick('pending_validation')}
          />
          <KpiCard
            index={2}
            label="En exécution"
            value={projectStats.inExecution}
            icon={<PlayCircle className="h-4 w-4 text-green-600" />}
            colorClass="bg-green-100 dark:bg-green-950"
            active={statusFilter === 'in_execution'}
            onClick={() => handleKpiClick('in_execution')}
          />
          <KpiCard
            index={3}
            label="En pause"
            value={projectStats.onHold}
            icon={<PauseCircle className="h-4 w-4 text-orange-600" />}
            colorClass="bg-orange-100 dark:bg-orange-950"
            active={statusFilter === 'on_hold'}
            onClick={() => handleKpiClick('on_hold')}
          />
          <KpiCard
            index={4}
            label="Archivées"
            value={projectStats.archived}
            icon={<Archive className="h-4 w-4 text-slate-500" />}
            colorClass="bg-slate-100 dark:bg-slate-800"
            active={statusFilter === 'archived'}
            onClick={() => handleKpiClick('archived')}
          />
        </div>
      </motion.div>

      {/* ── Filters bar ───────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.1 }}
        className="flex items-center gap-2 flex-wrap"
      >
        {/* Search */}
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher (intitulé, établissement, référence)…"
            className="pl-9"
          />
        </div>

        {/* Status chips */}
        <div className="flex gap-1.5 flex-wrap">
          {filterChips.map((c) => (
            <Button
              key={c.key}
              variant={statusFilter === c.key ? 'default' : 'outline'}
              size="sm"
              className="h-8 text-xs"
              onClick={() => setStatusFilter(c.key)}
            >
              {c.label}
            </Button>
          ))}
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 rounded-lg border bg-background p-1 ml-auto">
          <Button
            variant={viewMode === 'cards' ? 'default' : 'ghost'}
            size="icon"
            className="h-7 w-7"
            onClick={() => setViewMode('cards')}
            title="Vue cartes"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant={viewMode === 'table' ? 'default' : 'ghost'}
            size="icon"
            className="h-7 w-7"
            onClick={() => setViewMode('table')}
            title="Vue tableau"
          >
            <Table2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </motion.div>

      {/* ── Content ────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-12 justify-center">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Chargement des missions…
        </div>
      ) : !filteredProjects.length ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground"
        >
          <FolderKanban className="h-12 w-12 opacity-20" />
          <p className="text-sm">Aucune mission ne correspond à vos critères.</p>
          {canCreate && (
            <Button variant="outline" size="sm" onClick={openCreate} className="gap-1.5 mt-1">
              <Plus className="h-4 w-4" />
              Créer une mission
            </Button>
          )}
        </motion.div>
      ) : viewMode === 'cards' ? (
        /* ── Cards view ────────────────────────────────────────── */
        <motion.div
          variants={containerVariants}
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4"
        >
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onEdit={openEdit}
                onDelete={setDeleteTarget}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        /* ── Table view ─────────────────────────────────────────── */
        <Card>
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm font-semibold">
              {filteredProjects.length} mission{filteredProjects.length > 1 ? 's' : ''}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mission</TableHead>
                  <TableHead>DRAP / Établissement</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Période</TableHead>
                  <TableHead className="w-[80px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {filteredProjects.map((p, idx) => {
                    const sk = getStatusKey(p);
                    const cfg = STATUS_CONFIG[sk];
                    return (
                      <TableRow
                        key={p.id}
                        className="transition-colors hover:bg-primary/5"
                        style={{ animationDelay: `${Math.min(idx * 30, 200)}ms` }}
                      >
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <FolderKanban className="h-4 w-4 shrink-0 text-primary" />
                            <span className="truncate max-w-[200px]">{p.name}</span>
                          </div>
                          {p.referenceCode && (
                            <p className="text-[11px] text-muted-foreground pl-6">{p.referenceCode}</p>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          {[getDrapLabel(p.drap), p.establishment].filter(Boolean).join(' · ') || '—'}
                        </TableCell>
                        <TableCell className="text-sm">
                          {getMissionTypeLabel(p.missionType)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-[11px] ${cfg.className}`}>
                            <span className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${cfg.dotColor}`} />
                            {cfg.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                          {p.startDate}{p.endDate ? ` → ${p.endDate}` : ''}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Actions</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link to={`/projects/${p.id}`} className="flex items-center gap-2">
                                  <ExternalLink className="h-4 w-4" />
                                  Ouvrir
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openEdit(p)} className="flex items-center gap-2">
                                <Pencil className="h-4 w-4" />
                                Modifier
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteTarget(p)}
                                className="flex items-center gap-2 text-destructive focus:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                                Supprimer
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </AnimatePresence>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ── Create / Edit modal ───────────────────────────────── */}
      <ProjectCreateEditModal
        open={modalOpen}
        onClose={closeModal}
        project={editingProject}
        onSuccess={handleModalSuccess}
      />

      {/* ── Delete confirmation dialog ────────────────────────── */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Supprimer la mission
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Voulez-vous vraiment supprimer la mission{' '}
              <strong className="text-foreground">"{deleteTarget?.name}"</strong> ?
              Cette action est irréversible.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setDeleteTarget(null)}
                disabled={deleteMutation.isPending}
              >
                Annuler
              </Button>
              <Button
                variant="destructive"
                onClick={confirmDelete}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? (
                  <span className="flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Suppression…
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Trash2 className="h-4 w-4" />
                    Supprimer
                  </span>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProjectsPage;
