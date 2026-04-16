import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import taPerf from '@/services/api/taPerformance';
import { userService } from '@/services/api/userService';
import { projectService } from '@/services/api/projectService';

const TAPerformanceBoard = () => {
  const [from, setFrom] = useState<string>('');
  const [to, setTo] = useState<string>('');
  const [projectId, setProjectId] = useState<string>('__all__');
  const [q, setQ] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('__all__');

  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.getProjects(),
    staleTime: 5 * 60 * 1000,
  });

  const { data, refetch, isFetching } = useQuery({
    queryKey: ['ta-perf', from, to, typeFilter],
    queryFn: () => taPerf.computeAllPerformance({ from, to, type: typeFilter !== '__all__' ? (typeFilter as any) : undefined }),
  });

  const { data: tas } = useQuery({
    queryKey: ['users-ta'],
    queryFn: () => userService.getUsersByRole('Téléopérateur'),
    staleTime: 5 * 60 * 1000,
  });

  const taName = (id: string) => {
    const u = (tas || []).find((x: any) => x.id === id);
    return u ? `${u.fullName || u.email || u.id} (${id})` : id;
  };

  // Objective creation form
  const [objTaId, setObjTaId] = useState<string>('');
  const [objProjectId, setObjProjectId] = useState<string>('');
  const [objStart, setObjStart] = useState<string>('');
  const [objEnd, setObjEnd] = useState<string>('');
  const [objHours, setObjHours] = useState<string>('');
  const [objUnits, setObjUnits] = useState<string>('');
  const [objTasks, setObjTasks] = useState<string>('');

  const list = useMemo(() => {
    let arr = (data || []) as any[];
    if (projectId && projectId !== '__all__') arr = arr.filter(x => x.projectId === projectId);
    if (typeFilter && typeFilter !== '__all__') arr = arr.filter(x => x.projectType === typeFilter);
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      arr = arr.filter(x => x.taId.toLowerCase().includes(s) || (x.projectName || '').toLowerCase().includes(s));
    }
    return arr;
  }, [data, projectId, typeFilter, q]);

  const exportCsv = () => {
    const header = "Agent ID;Type;Mission;Heures;Unités;Logs;Cibles H;Cibles U;Cibles Tâches;Tâches Fait;En cours;Taux H%;Taux U%;Taux T%\n";
    const lines = list.map(x => [
      x.taId,
      x.projectType || '',
      x.projectName,
      x.hours,
      x.units,
      x.logsCount,
      x.targetHours,
      x.targetUnits,
      x.targetTasks,
      x.tasksCompleted,
      x.tasksInProgress,
      x.hoursRate,
      x.unitsRate,
      x.tasksRate,
    ].join(';'));
    const csv = header + lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'ta-performance.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Performance agents par mission</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-6">
          <div>
            <div className="text-xs text-muted-foreground mb-1">De</div>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">À</div>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Mission</div>
            <Select value={(projectId || '__all__') as any} onValueChange={(v) => setProjectId(v)}>
              <SelectTrigger><SelectValue placeholder="Tous" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tous</SelectItem>
                {(projects || []).map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Type de mission</div>
            <Select value={(typeFilter || '__all__') as any} onValueChange={(v) => setTypeFilter(v)}>
              <SelectTrigger><SelectValue placeholder="Tous" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tous</SelectItem>
                <SelectItem value="CATI">CATI</SelectItem>
                <SelectItem value="F2F">Face to Face</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <div className="text-xs text-muted-foreground mb-1">Recherche (agent, mission)</div>
            <Input placeholder="Rechercher..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="md:col-span-6 flex gap-2">
            <Button onClick={() => refetch()} disabled={isFetching}>Actualiser</Button>
            <Button variant="outline" onClick={exportCsv}>Exporter CSV</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Créer un objectif (agent × mission)</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-5">
          <div>
            <div className="text-xs text-muted-foreground mb-1">Agent</div>
            <Select value={(objTaId || '') as any} onValueChange={setObjTaId}>
              <SelectTrigger><SelectValue placeholder="Choisir un agent" /></SelectTrigger>
              <SelectContent>
                {(tas || []).map((u: any) => (
                  <SelectItem key={u.id} value={u.id}>{u.fullName || u.email || u.id}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Mission</div>
            <Select value={(objProjectId || '') as any} onValueChange={setObjProjectId}>
              <SelectTrigger><SelectValue placeholder="Choisir une mission" /></SelectTrigger>
              <SelectContent>
                {(projects || []).map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Début</div>
            <Input type="date" value={objStart} onChange={(e) => setObjStart(e.target.value)} />
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Fin</div>
            <Input type="date" value={objEnd} onChange={(e) => setObjEnd(e.target.value)} />
          </div>
          <div className="md:col-span-5 grid gap-3 md:grid-cols-3">
            <Input type="number" placeholder="Cible heures" value={objHours} onChange={(e) => setObjHours(e.target.value)} />
            <Input type="number" placeholder="Cible unités" value={objUnits} onChange={(e) => setObjUnits(e.target.value)} />
            <Input type="number" placeholder="Cible tâches" value={objTasks} onChange={(e) => setObjTasks(e.target.value)} />
            <div className="md:col-span-3">
              <Button onClick={async () => {
                if (!objTaId || !objProjectId || !objStart || !objEnd) return;
                await taPerf.upsertObjective({
                  taId: objTaId,
                  projectId: objProjectId,
                  periodStart: objStart,
                  periodEnd: objEnd,
                  targetHours: objHours ? Number(objHours) : undefined,
                  targetUnits: objUnits ? Number(objUnits) : undefined,
                  targetTasks: objTasks ? Number(objTasks) : undefined,
                } as any);
                setObjHours(''); setObjUnits(''); setObjTasks('');
                await refetch();
              }}>Enregistrer</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-md border overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Agent</TableHead>
              <TableHead>Mission</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Heures</TableHead>
              <TableHead className="text-right">Unités</TableHead>
              <TableHead className="text-right">Logs</TableHead>
              <TableHead className="text-right">Tâches</TableHead>
              <TableHead>Atteinte objectifs</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">Aucune donnée</TableCell></TableRow>
            ) : list.map((x) => (
              <TableRow key={`${x.taId}-${x.projectId}`}>
                <TableCell className="text-xs">{taName(x.taId)}</TableCell>
                <TableCell className="font-medium">{x.projectName}</TableCell>
                <TableCell>{x.projectType || '—'}</TableCell>
                <TableCell className="text-right">{x.hours}</TableCell>
                <TableCell className="text-right">{x.units}</TableCell>
                <TableCell className="text-right">{x.logsCount}</TableCell>
                <TableCell className="text-right">{x.tasksCompleted} <span className="text-muted-foreground">/</span> {x.tasksInProgress}</TableCell>
                <TableCell>
                  <div className="space-y-1 min-w-[220px]">
                    <div className="text-[11px] text-muted-foreground">Heures: {x.hours} / {x.targetHours || 0} ({x.hoursRate}%)</div>
                    <Progress value={x.hoursRate} className="h-2" />
                    <div className="text-[11px] text-muted-foreground">Unités: {x.units} / {x.targetUnits || 0} ({x.unitsRate}%)</div>
                    <Progress value={x.unitsRate} className="h-2" />
                    <div className="text-[11px] text-muted-foreground">Tâches: {x.tasksCompleted} / {x.targetTasks || 0} ({x.tasksRate}%)</div>
                    <Progress value={x.tasksRate} className="h-2" />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default TAPerformanceBoard;
