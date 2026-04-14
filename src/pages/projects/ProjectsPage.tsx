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
import { ROLES } from '@/config/roles';
import { FolderKanban, Search, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';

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
    return [...ROLES.ADMIN, ...ROLES.SUPERVISOR, ...ROLES.CHEF_PROJET, ...ROLES.QUALITY_CONTROL].includes(r as any);
  })();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<'all' | string>('all');

  const normalizeStatus = (status: unknown) => String(status || "").trim().toLowerCase();

  const projectStats = useMemo(() => {
    const rows = data || [];
    const total = rows.length;
    const active = rows.filter((p: any) => ["active", "actif", "en_cours", "en cours"].includes(normalizeStatus(p.status))).length;
    const draft = rows.filter((p: any) => ["draft", "brouillon"].includes(normalizeStatus(p.status))).length;
    return { total, active, draft };
  }, [data]);

  const filteredProjects = useMemo(() => {
    const rows = data || [];
    return rows.filter((p: any) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch = !q || String(p.name || '').toLowerCase().includes(q) || String(p.client || '').toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || normalizeStatus(p.status) === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [data, searchQuery, statusFilter]);

  const allStatuses = useMemo(() => {
    const uniq = new Set((data || []).map((p: any) => normalizeStatus(p.status)).filter(Boolean));
    return Array.from(uniq);
  }, [data]);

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
            <h1 className="text-2xl font-bold">Pilotage des projets</h1>
            <p className="text-muted-foreground">Suivi des dossiers, statuts d'avancement et documentation opérationnelle.</p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            DGAP — Coordination des projets
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">Total</p><p className="text-2xl font-semibold">{projectStats.total}</p></CardContent></Card>
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">Actifs</p><p className="text-2xl font-semibold">{projectStats.active}</p></CardContent></Card>
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">Brouillons</p><p className="text-2xl font-semibold">{projectStats.draft}</p></CardContent></Card>
        </div>
      </motion.div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="relative min-w-[260px] flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Rechercher un projet ou client..." className="pl-9" />
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant={statusFilter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter('all')}>Tous</Button>
          {allStatuses.map((status) => (
            <Button key={status} variant={statusFilter === status ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(status)}>
              {status}
            </Button>
          ))}
        </div>
        {canCreate && (
          <Button onClick={() => navigate('/projects/new')}>Nouveau projet</Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Liste des projets</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-sm text-muted-foreground">Chargement…</div>
          ) : !filteredProjects || filteredProjects.length === 0 ? (
            <div className="text-sm text-muted-foreground">Aucun projet.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Dates</TableHead>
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
                    <TableCell>{p.client || '—'}</TableCell>
                    <TableCell><Badge variant="outline">{p.status}</Badge></TableCell>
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
