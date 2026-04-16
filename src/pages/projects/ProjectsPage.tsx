import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { projectService } from '@/services/api/projectService';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { FolderKanban, Search, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { ALL_APP_ROLES } from '@/config/dgapReference';

const ProjectsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.getProjects(),
  });

  useEffect(() => {
    // légère actualisation à l'ouverture
    refetch().catch(() => {});
  }, [refetch]);

  const canCreate = (() => {
    const r = (user?.role || '') as string;
    return ALL_APP_ROLES.includes(r);
  })();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_validation' | 'in_execution' | 'on_hold' | 'archived'>('all');

  const normalizeStatus = (status: unknown) => String(status || "").trim().toLowerCase();
  const isArchived = (p: any) => normalizeStatus(p?.status) === 'archived';
  const isOnHold = (p: any) => normalizeStatus(p?.status) === 'on_hold';
  const isActive = (p: any) => normalizeStatus(p?.status) === 'active';
  const isApproved = (p: any) => !!p?.approved;
  const statusKey = (p: any): 'pending_validation' | 'in_execution' | 'on_hold' | 'archived' => {
    if (isArchived(p)) return 'archived';
    if (isOnHold(p)) return 'on_hold';
    if (!isApproved(p)) return 'pending_validation';
    return 'in_execution';
  };

  const projectStats = useMemo(() => {
    const rows = data || [];
    const total = rows.length;
    const pendingValidation = rows.filter((p: any) => statusKey(p) === 'pending_validation').length;
    const inExecution = rows.filter((p: any) => statusKey(p) === 'in_execution').length;
    const onHold = rows.filter((p: any) => statusKey(p) === 'on_hold').length;
    const archived = rows.filter((p: any) => statusKey(p) === 'archived').length;
    return { total, pendingValidation, inExecution, onHold, archived };
  }, [data]);

  const filteredProjects = useMemo(() => {
    const rows = data || [];
    return rows.filter((p: any) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.client || '').toLowerCase().includes(q) ||
        (Array.isArray(p.agencies) ? p.agencies.join(' ').toLowerCase().includes(q) : false);
      const matchStatus = statusFilter === 'all' || statusKey(p) === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [data, searchQuery, statusFilter]);

  const filterChips = useMemo(() => {
    return [
      { key: 'all' as const, label: 'Toutes' },
      { key: 'pending_validation' as const, label: 'En attente de validation' },
      { key: 'in_execution' as const, label: 'En exécution' },
      { key: 'on_hold' as const, label: 'En pause' },
      { key: 'archived' as const, label: 'Archivées' },
    ];
  }, []);

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        className="rounded-xl border bg-card p-4 md:p-5"
      >
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold">Pilotage des missions</h1>
            <p className="text-muted-foreground">
              Suivi des missions, circuit de validation, exécution et traçabilité — DGAP.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            DGAP — Coordination des missions
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-5 gap-3">
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">Total</p><p className="text-2xl font-semibold">{projectStats.total}</p></CardContent></Card>
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">À valider</p><p className="text-2xl font-semibold">{projectStats.pendingValidation}</p></CardContent></Card>
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">En exécution</p><p className="text-2xl font-semibold">{projectStats.inExecution}</p></CardContent></Card>
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">En pause</p><p className="text-2xl font-semibold">{projectStats.onHold}</p></CardContent></Card>
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">Archivées</p><p className="text-2xl font-semibold">{projectStats.archived}</p></CardContent></Card>
        </div>
      </motion.div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="relative min-w-[260px] flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Rechercher une mission (intitulé, établissement, référence)..." className="pl-9" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {filterChips.map((c) => (
            <Button
              key={c.key}
              variant={statusFilter === c.key ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(c.key)}
            >
              {c.label}
            </Button>
          ))}
        </div>
        {canCreate && (
          <Button onClick={() => navigate('/projects/new')}>Nouvelle mission</Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Liste des missions</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-sm text-muted-foreground">Chargement…</div>
          ) : !filteredProjects || filteredProjects.length === 0 ? (
            <div className="text-sm text-muted-foreground">Aucune mission.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mission</TableHead>
                  <TableHead>Ressort / Établissement</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Période</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProjects.map((p, idx) => (
                  <TableRow
                    key={p.id}
                    className="transition-colors hover:bg-primary/5"
                    style={{ animationDelay: `${Math.min(idx * 40, 240)}ms` }}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <FolderKanban className="h-4 w-4 text-primary" />
                        {p.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      {p.drap || ((Array.isArray(p.agencies) && p.agencies.length > 0) ? p.agencies.join(', ') : '—')}
                      {p.establishment ? ` • ${p.establishment}` : ''}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {statusKey(p) === 'pending_validation'
                          ? 'En attente de validation'
                          : statusKey(p) === 'in_execution'
                          ? 'En exécution'
                          : statusKey(p) === 'on_hold'
                          ? 'En pause'
                          : 'Archivée'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {p.startDate} {p.endDate ? `→ ${p.endDate}` : ''}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link to={`/projects/${p.id}`} className="text-primary hover:underline">Ouvrir</Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProjectsPage;
