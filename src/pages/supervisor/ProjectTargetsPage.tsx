import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { projectService } from '@/services/api/projectService';
import projectTargets from '@/services/api/projectTargets';

const pad = (n: number) => String(n).padStart(2, '0');

const ProjectTargetsPage = () => {
  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.getProjects(),
    staleTime: 5 * 60 * 1000,
  });

  const [projectId, setProjectId] = useState<string>('');
  const [month, setMonth] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}`;
  });

  const selectedProject = useMemo(() => (projects || []).find((p: any) => p.id === projectId), [projects, projectId]);
  const projectType = (selectedProject as any)?.projectType as ('CATI'|'F2F'|undefined);

  // local editable state: day -> { hours, units, tasks }
  const [rows, setRows] = useState<Record<string, { hours: string; units: string; tasks: string }>>({});
  const [loading, setLoading] = useState(false);

  const year = Number(month.slice(0,4));
  const monthIndex = Number(month.slice(5,7)) - 1;
  const days = useMemo(() => {
    if (Number.isNaN(year) || Number.isNaN(monthIndex)) return [] as string[];
    const last = new Date(year, monthIndex + 1, 0).getDate();
    return Array.from({ length: last }, (_, i) => `${year}-${pad(monthIndex+1)}-${pad(i+1)}`);
  }, [year, monthIndex]);

  // load targets for the selected month
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!projectId || !month) return;
      setLoading(true);
      try {
        const from = `${month}-01`;
        const to = `${month}-${pad(new Date(year, monthIndex + 1, 0).getDate())}`;
        const tgs = await projectTargets.listTargets({ projectId, from, to });
        if (!mounted) return;
        const map: Record<string, { hours: string; units: string; tasks: string }> = {};
        for (const d of days) {
          const t = tgs.find(tt => tt.date === d);
          map[d] = {
            hours: t?.targetHours != null ? String(t.targetHours) : '',
            units: t?.targetUnits != null ? String(t.targetUnits) : '',
            tasks: t?.targetTasks != null ? String(t.targetTasks) : '',
          };
        }
        setRows(map);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [projectId, month, days, monthIndex, year]);

  const setCell = (date: string, field: 'hours'|'units'|'tasks', value: string) => {
    setRows(prev => ({ ...prev, [date]: { ...prev[date], [field]: value } }));
  };

  const applyDefaultToAll = (h: string, u: string, t: string) => {
    setRows(prev => {
      const next: typeof prev = { ...prev };
      for (const d of days) {
        next[d] = {
          hours: h ?? prev[d]?.hours ?? '',
          units: u ?? prev[d]?.units ?? '',
          tasks: t ?? prev[d]?.tasks ?? '',
        };
      }
      return next;
    });
  };

  const saveAll = async () => {
    if (!projectId) return;
    const createdBy = 'system';
    for (const d of days) {
      const r = rows[d] || { hours: '', units: '', tasks: '' };
      const hasAny = (r.hours && Number(r.hours) >= 0) || (r.units && Number(r.units) >= 0) || (r.tasks && Number(r.tasks) >= 0);
      if (!hasAny) continue;
      await projectTargets.upsertTarget({
        projectId,
        date: d,
        targetHours: r.hours ? Number(r.hours) : undefined,
        targetUnits: r.units ? Number(r.units) : undefined,
        targetTasks: r.tasks ? Number(r.tasks) : undefined,
        createdBy,
      } as any);
    }
  };

  const [bulkH, setBulkH] = useState('');
  const [bulkU, setBulkU] = useState('');
  const [bulkT, setBulkT] = useState('');

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <Card>
          <CardHeader>
          <CardTitle>Objectifs journaliers par mission</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <div>
            <Label className="text-xs">Mission</Label>
            <Select value={(projectId || '') as any} onValueChange={setProjectId}>
              <SelectTrigger><SelectValue placeholder="Choisir une mission" /></SelectTrigger>
              <SelectContent>
                {(projects || []).map((p: any) => (
                  <SelectItem value={p.id} key={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedProject && (
              <div className="text-xs text-muted-foreground mt-1">Type: <span className="font-medium">{projectType || '—'}</span></div>
            )}
          </div>
          <div>
            <Label className="text-xs">Mois</Label>
            <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Prérégler (Heures / Unités / Tâches)</Label>
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="H" value={bulkH} onChange={(e) => setBulkH(e.target.value)} />
              <Input placeholder="U" value={bulkU} onChange={(e) => setBulkU(e.target.value)} />
              <Input placeholder="T" value={bulkT} onChange={(e) => setBulkT(e.target.value)} />
            </div>
            <Button className="mt-2" variant="outline" onClick={() => applyDefaultToAll(bulkH, bulkU, bulkT)}>Appliquer à tous les jours</Button>
          </div>
          <div className="flex items-end">
            <Button disabled={!projectId || loading} onClick={saveAll}>Enregistrer tout</Button>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-md border overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/40">
              <th className="text-left p-2">Date</th>
              <th className="text-left p-2">Heures</th>
              <th className="text-left p-2">Unités</th>
              <th className="text-left p-2">Tâches</th>
            </tr>
          </thead>
          <tbody>
            {(!projectId || days.length === 0) ? (
              <tr><td colSpan={4} className="text-center text-muted-foreground p-4">Choisissez une mission et un mois</td></tr>
            ) : days.map((d) => (
              <tr key={d} className="border-t">
                <td className="p-2 whitespace-nowrap font-mono text-xs">{d}</td>
                <td className="p-2"><Input type="number" inputMode="decimal" value={rows[d]?.hours ?? ''} onChange={(e) => setCell(d, 'hours', e.target.value)} placeholder="—" /></td>
                <td className="p-2"><Input type="number" inputMode="numeric" value={rows[d]?.units ?? ''} onChange={(e) => setCell(d, 'units', e.target.value)} placeholder="—" /></td>
                <td className="p-2"><Input type="number" inputMode="numeric" value={rows[d]?.tasks ?? ''} onChange={(e) => setCell(d, 'tasks', e.target.value)} placeholder="—" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProjectTargetsPage;
