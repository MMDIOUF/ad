import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/use-toast';
import { projectService } from '@/services/api/projectService';
import taPerf from '@/services/api/taPerformance';
import taGroupService, { TAType } from '@/services/api/taGroupService';
import { userService } from '@/services/api/userService';

const EndOfDayWizard = () => {
  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.getProjects(),
    staleTime: 5 * 60 * 1000,
  });

  // Step state
  const [step, setStep] = useState(1);
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0,10));
  const [type, setType] = useState<TAType>('CATI');
  const [projectId, setProjectId] = useState<string>('');

  // TA list filtered by type
  const [tas, setTAs] = useState<any[]>([]);
  useEffect(() => {
    const load = async () => {
      const ids = taGroupService.listByType(type);
      const all = await userService.getUsersByRole('Téléopérateur');
      const list = all.filter((u: any) => ids.includes(u.id));
      setTAs(list);
    };
    load();
  }, [type]);

  const filteredProjects = useMemo(() => {
    return (projects || []).filter((p: any) => p.projectType === type);
  }, [projects, type]);

  // Work rows by TA
  const [rows, setRows] = useState<Record<string, { hours: string; units: string; tasks: string; notes: string }>>({});
  useEffect(() => {
    // reset rows when TA list changes
    setRows(prev => {
      const next: typeof prev = {};
      for (const ta of tas) {
        next[ta.id] = prev[ta.id] || { hours: '', units: '', tasks: '', notes: '' };
      }
      return next;
    });
  }, [tas]);

  const setCell = (taId: string, field: 'hours'|'units'|'tasks'|'notes', value: string) => {
    setRows(prev => ({ ...prev, [taId]: { ...prev[taId], [field]: value } }));
  };

  const save = async () => {
    if (!projectId) { toast({ title: 'Mission requise', description: 'Choisissez une mission', variant: 'destructive' }); return; }
    let count = 0;
    for (const ta of tas) {
      const r = rows[ta.id] || { hours: '', units: '', tasks: '', notes: '' };
      const hasAny = (r.hours && Number(r.hours) >= 0) || (r.units && Number(r.units) >= 0) || (r.tasks && Number(r.tasks) >= 0) || r.notes;
      if (!hasAny) continue;
      await taPerf.addLog({
        taId: ta.id,
        projectId,
        date,
        hours: r.hours ? Number(r.hours) : undefined,
        units: r.units ? Number(r.units) : undefined,
        notes: r.notes || undefined,
      });
      count++;
    }
    toast({ title: 'Fin de journée enregistrée', description: `${count} enregistrements créés` });
    setRows({});
  };

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Assistant fin de journée</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div>
            <Label className="text-xs">Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Type</Label>
            <Select value={(type || 'CATI') as any} onValueChange={(v) => setType(v as TAType)}>
              <SelectTrigger><SelectValue placeholder="Choisir un type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="CATI">CATI</SelectItem>
                <SelectItem value="F2F">Face to Face</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Mission</Label>
            <Select value={(projectId || '') as any} onValueChange={setProjectId}>
              <SelectTrigger><SelectValue placeholder="Choisir une mission" /></SelectTrigger>
              <SelectContent>
                {filteredProjects.map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
          <CardHeader>
            <CardTitle>Saisie par agents ({tas.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {tas.length === 0 ? (
            <div className="text-sm text-muted-foreground">Aucun agent assigné au type {type}</div>
          ) : (
            <div className="rounded-md border overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/40">
                    <th className="text-left p-2">Agent</th>
                    <th className="text-left p-2">Heures</th>
                    <th className="text-left p-2">Unités</th>
                    <th className="text-left p-2">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {tas.map((ta: any) => (
                    <tr key={ta.id} className="border-t">
                      <td className="p-2 whitespace-nowrap">{ta.fullName || ta.id} <span className="text-xs text-muted-foreground">({ta.id})</span></td>
                      <td className="p-2"><Input type="number" inputMode="decimal" value={rows[ta.id]?.hours ?? ''} onChange={(e) => setCell(ta.id, 'hours', e.target.value)} placeholder="—" /></td>
                      <td className="p-2"><Input type="number" inputMode="numeric" value={rows[ta.id]?.units ?? ''} onChange={(e) => setCell(ta.id, 'units', e.target.value)} placeholder="—" /></td>
                      <td className="p-2"><Input value={rows[ta.id]?.notes ?? ''} onChange={(e) => setCell(ta.id, 'notes', e.target.value)} placeholder="Note (facultatif)" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-4 flex justify-end">
            <Button onClick={save} disabled={!projectId}>Enregistrer</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EndOfDayWizard;
