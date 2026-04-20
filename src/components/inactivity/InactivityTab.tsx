import { useEffect, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

export type InactivityRow = { taId: string; taName: string; inactivityBusinessDays: number; severity?: 'active'|'warning'|'critical'|'never'; neverConnected?: boolean };

export default function InactivityTab({ userId }: { userId?: string }) {
  const [rows, setRows] = useState<InactivityRow[]>([]);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'days_desc'|'days_asc'|'name_asc'>('days_desc');
  const [minDays, setMinDays] = useState<number>(7);

  // load per-user view from localStorage
  useEffect(() => {
    if (!userId) return;
    const key = 'ta_inactivity_view_' + userId;
    const load = () => {
      try {
        const raw = localStorage.getItem(key);
        const arr = raw ? JSON.parse(raw) : [];
        setRows(Array.isArray(arr) ? arr : []);
      } catch { setRows([]); }
    };
    load();
    const onStorage = (e: StorageEvent) => { if (!e.key || e.key === key) load(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [userId]);

  const filtered = useMemo(() => {
    let list = rows;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(r => (r.taName || '').toLowerCase().includes(q));
    }
    // apply min-days filter; always include neverConnected
    list = list.filter(r => r.neverConnected || (Number(r.inactivityBusinessDays) >= Number(minDays || 0)));
    switch (sort) {
      case 'days_asc':
        return [...list].sort((a,b) => a.inactivityBusinessDays - b.inactivityBusinessDays);
      case 'name_asc':
        return [...list].sort((a,b) => (a.taName || '').localeCompare(b.taName || ''));
      default:
        return [...list].sort((a,b) => b.inactivityBusinessDays - a.inactivityBusinessDays);
    }
  }, [rows, query, sort, minDays]);

  const exportCSV = () => {
    try {
      const header = "Nom de l'agent,Inactivité (jours ouvrés)\n";
      const body = filtered.map(r => `${escapeCsv(r.taName)},${r.inactivityBusinessDays}`).join('\n');
      const csv = header + body;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `inactivite_agents_${userId || 'user'}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch {}
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
        <div className="flex gap-2 items-center flex-wrap">
          <Input placeholder="Rechercher un agent" value={query} onChange={(e) => setQuery(e.target.value)} className="w-56" />
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Jours ouvrés min</span>
            <Input type="number" inputMode="numeric" min={0} className="w-20 h-9" value={String(minDays)} onChange={(e) => setMinDays(Number(e.target.value || 0))} />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as any)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Trier par" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="days_desc">Durée décroissante</SelectItem>
              <SelectItem value="days_asc">Durée croissante</SelectItem>
              <SelectItem value="name_asc">Nom A-Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Button onClick={exportCSV} variant="outline">Exporter CSV</Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-sm text-muted-foreground">Aucun agent inactif (≥ 7 jours ouvrés) trouvé sous votre responsabilité.</div>
      ) : (
        <div className="rounded-md border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/40">
                <th className="text-left p-2">Nom de l'agent</th>
                <th className="text-left p-2 w-40">Jours ouvrés d'inactivité</th>
                <th className="text-left p-2 w-40">Sévérité</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.taId} className="border-t">
                  <td className="p-2 whitespace-nowrap">{r.taName}</td>
                  <td className="p-2">{r.inactivityBusinessDays}</td>
                  <td className="p-2">
                    <SeverityBadge severity={r.severity} never={r.neverConnected} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function escapeCsv(s: string) {
  const needs = /[",\n]/.test(s);
  return needs ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function SeverityBadge({ severity, never }: { severity?: InactivityRow['severity']; never?: boolean }) {
  const label = never ? 'Jamais connecté' : (severity === 'critical' ? 'Critique' : severity === 'warning' ? 'Warning' : 'Actif');
  const cls = never ? 'bg-gray-100 text-gray-700 border-gray-200' : severity === 'critical' ? 'bg-red-100 text-red-700 border-red-200' : severity === 'warning' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-emerald-100 text-emerald-700 border-emerald-200';
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs border ${cls}`}>{label}</span>;
}
