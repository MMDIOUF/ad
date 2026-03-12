import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { projectService } from '@/services/api/projectService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Folder, FolderOpen, PauseCircle, Archive, Lock } from 'lucide-react';
import type { Project } from '@/types/project';

interface ProjectKPIsProps {
  variant?: 'full' | 'compact';
}

const ProjectKPIs = ({ variant = 'full' }: ProjectKPIsProps) => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.getProjects(),
    retry: false,
  });

  const { total, active, onHold, archived, privates, startedThisMonth } = useMemo(() => {
    const list = (data || []) as Project[];
    const total = list.length;
    const active = list.filter(p => p.status === 'active').length;
    const onHold = list.filter(p => p.status === 'on_hold').length;
    const archived = list.filter(p => p.status === 'archived').length;
    const privates = list.filter(p => !!p.isPrivate).length;
    const now = new Date();
    const startedThisMonth = list.filter(p => {
      if (!p.startDate) return false;
      const d = new Date(p.startDate);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }).length;
    return { total, active, onHold, archived, privates, startedThisMonth };
  }, [data]);

  const loadingCard = (
    <Card className="min-h-[120px]">
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Projets</CardTitle></CardHeader>
      <CardContent><div className="text-sm text-muted-foreground">Chargement…</div></CardContent>
    </Card>
  );

  const cards = (
    <>
      <Card className="shadow-card border-l-4 border-blue-500/70 bg-card/95 hover:bg-card transition-colors">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total projets</CardTitle>
          <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center"><Folder className="h-4 w-4" /></div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-extrabold tracking-tight text-blue-700">{total}</div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => navigate('/projects')}>Voir</Button>
            <Button size="sm" onClick={() => navigate('/projects/new')}>Nouveau</Button>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-card border-l-4 border-emerald-500/70 bg-card/95 hover:bg-card transition-colors">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Actifs</CardTitle>
          <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center"><FolderOpen className="h-4 w-4" /></div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-extrabold tracking-tight text-emerald-700">{active}</div>
          <p className="text-xs text-muted-foreground">Début ce mois: {startedThisMonth}</p>
        </CardContent>
      </Card>

      <Card className="shadow-card border-l-4 border-amber-500/70 bg-card/95 hover:bg-card transition-colors">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">En pause</CardTitle>
          <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center"><PauseCircle className="h-4 w-4" /></div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-extrabold tracking-tight text-amber-700">{onHold}</div>
          <p className="text-xs text-muted-foreground">Projets à relancer</p>
        </CardContent>
      </Card>

      <Card className="shadow-card border-l-4 border-slate-500/70 bg-card/95 hover:bg-card transition-colors">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Archivés</CardTitle>
          <div className="h-8 w-8 rounded-lg bg-slate-50 text-slate-700 flex items-center justify-center"><Archive className="h-4 w-4" /></div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-extrabold tracking-tight text-slate-700">{archived}</div>
          <p className="text-xs text-muted-foreground">Historique</p>
        </CardContent>
      </Card>

      {variant === 'full' && (
        <Card className="shadow-card border-l-4 border-purple-500/70 bg-card/95 hover:bg-card transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Privés</CardTitle>
            <div className="h-8 w-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center"><Lock className="h-4 w-4" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold tracking-tight text-purple-700">{privates}</div>
            <p className="text-xs text-muted-foreground">Accès restreint</p>
          </CardContent>
        </Card>
      )}
    </>
  );

  const errorCard = (
    <Card className="min-h-[120px]">
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Projets</CardTitle></CardHeader>
      <CardContent>
        <div className="text-sm text-red-600">Impossible de charger les projets.</div>
        <div className="text-xs text-muted-foreground break-words mt-1">{(error as any)?.message || 'Erreur inconnue'}</div>
        <div className="mt-3">
          <Button size="sm" onClick={() => navigate('/projects')}>Ouvrir la page Projets</Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {isLoading ? loadingCard : error ? errorCard : cards}
    </div>
  );
};

export default ProjectKPIs;
