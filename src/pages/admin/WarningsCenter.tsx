import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { projectService } from '@/services/api/projectService';
import projectTargets from '@/services/api/projectTargets';

const pad = (n: number) => String(n).padStart(2, '0');

const WarningsCenter = () => {
  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.getProjects(),
    staleTime: 5 * 60 * 1000,
  });

  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0,10));
  const [typeFilter, setTypeFilter] = useState<string>('__all__');
  const [projectId, setProjectId] = useState<string>('__all__');
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<any[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const filteredProjects = useMemo(() => {
    let list = (projects || []) as any[];
    if (typeFilter !== '__all__') list = list.filter(p => (p as any).projectType === typeFilter);
    if (projectId !== '__all__') list = list.filter(p => p.id === projectId);
    return list;
  }, [projects, typeFilter, projectId]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const stats = await Promise.all(filteredProjects.map(p => projectTargets.computeDailyStatus(p.id, date)));
        if (mounted) setRows(stats);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [filteredProjects, date, refreshKey]);

  const badge = (sev: string) => {
    switch (sev) {
      case 'critical': return <Badge variant="destructive">Critique</Badge>;
      case 'warning': return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Warning</Badge>;
      case 'comfort': return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Confort</Badge>;
      default: return <Badge variant="outline">—</Badge>;
    }
  };

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <Card>
          <CardHeader>
          <CardTitle>Centre d’alertes missions</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-5">
          <div>
            <div className="text-xs text-muted-foreground mb-1">Date</div>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Type</div>
            <Select value={(typeFilter || '__all__') as any} onValueChange={setTypeFilter}>
              <SelectTrigger><SelectValue placeholder="Tous" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tous</SelectItem>
                <SelectItem value="CATI">CATI</SelectItem>
                <SelectItem value="F2F">Face to Face</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <div className="text-xs text-muted-foreground mb-1">Mission</div>
            <Select value={(projectId || '__all__') as any} onValueChange={setProjectId}>
              <SelectTrigger><SelectValue placeholder="Tous" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tous</SelectItem>
                {(projects || []).map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button onClick={() => setRefreshKey((k) => k + 1)} disabled={loading}>Actualiser</Button>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-md border overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/40">
              <th className="text-left p-2">Mission</th>
              <th className="text-left p-2">Type</th>
              <th className="text-left p-2">Heures</th>
              <th className="text-left p-2">Unités</th>
              <th className="text-left p-2">Tâches</th>
              <th className="text-left p-2">Sévérité</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td className="text-center text-muted-foreground p-4" colSpan={6}>{loading ? 'Chargement…' : 'Aucune donnée'}</td></tr>
            ) : rows.map((r) => (
              <tr key={`${r.projectId}-${r.date}`} className="border-t">
                <td className="p-2">{r.projectName}</td>
                <td className="p-2">{r.projectType || '—'}</td>
                <td className="p-2">{r.actual.hours ?? 0} / {r.targets?.targetHours ?? 0} ({r.rates.hoursRate}%)</td>
                <td className="p-2">{r.actual.units ?? 0} / {r.targets?.targetUnits ?? 0} ({r.rates.unitsRate}%)</td>
                <td className="p-2">{r.actual.tasks ?? 0} / {r.targets?.targetTasks ?? 0} ({r.rates.tasksRate}%)</td>
                <td className="p-2">{badge(r.severity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default WarningsCenter;
