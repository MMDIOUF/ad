import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import inactivityService from '@/services/api/inactivityService';
import { userService } from '@/services/api/userService';
import { useAuth } from '@/contexts/AuthContext';

const InactivityMonitor = () => {
  const [warnDays, setWarnDays] = useState('7');
  const [critDays, setCritDays] = useState('14');
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [requests, setRequests] = useState(inactivityService.listRequests());
  const { user } = useAuth();

  const scan = async () => {
    setLoading(true);
    try {
      const list = await inactivityService.scanInactivity({ warnDays: Number(warnDays) || 7, critDays: Number(critDays) || 14 });
      setRows(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { scan(); }, []);

  const sevBadge = (s: string) => s === 'critical'
    ? <Badge variant="destructive">Critique</Badge>
    : s === 'warning' ? <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Warning</Badge>
    : <Badge variant="outline">—</Badge>;

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Inactivité (agents)</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-5">
          <div>
            <div className="text-xs text-muted-foreground mb-1">Alerte (jours ouvrés)</div>
            <Input type="number" value={warnDays} onChange={(e) => setWarnDays(e.target.value)} />
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Critique (jours ouvrés)</div>
            <Input type="number" value={critDays} onChange={(e) => setCritDays(e.target.value)} />
          </div>
          <div className="flex items-end">
            <Button onClick={scan} disabled={loading}>{loading ? 'Scan…' : 'Scanner'}</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Statut</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Agent</TableHead>
                  <TableHead>Dernière activité</TableHead>
                  <TableHead>Dernière connexion</TableHead>
                  <TableHead className="text-right">Jours ouvrés</TableHead>
                  <TableHead>Severité</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">{loading ? 'Chargement…' : 'Aucune donnée'}</TableCell></TableRow>
                ) : rows.map((r) => (
                  <TableRow key={r.taId}>
                    <TableCell className="font-medium">{r.taName} <span className="text-xs text-muted-foreground">({r.taId})</span></TableCell>
                    <TableCell>{r.lastActivity || '—'}</TableCell>
                    <TableCell>{r.lastLogin || '—'}</TableCell>
                    <TableCell className="text-right">{r.inactivityBusinessDays}</TableCell>
                    <TableCell>{sevBadge(r.severity)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {/* Admin: désactivation directe */}
                        {(['Super Admin','Admin'] as const).includes((user?.role || '') as any) && (
                          <Button size="sm" variant="destructive" onClick={async () => {
                            try { await userService.updateUserStatus(r.taId, 'inactive'); await scan(); } catch {}
                          }}>Désactiver</Button>
                        )}
                        {/* Demande pour trace */}
                        <Button size="sm" variant="outline" onClick={() => {
                          const reason = prompt('Motif de la demande de désactivation ?') || undefined;
                          inactivityService.requestDeactivation(r.taId, user?.id || 'ADMIN', reason);
                          setRequests(inactivityService.listRequests());
                        }}>Demander désactivation</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Demandes de désactivation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Agent</TableHead>
                  <TableHead>Créée le</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Aucune demande</TableCell></TableRow>
                ) : requests.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell className="font-mono text-xs">{req.id}</TableCell>
                    <TableCell>{req.taId}</TableCell>
                    <TableCell>{new Date(req.createdAt).toISOString().replace('T',' ').slice(0,16)}</TableCell>
                    <TableCell>{req.status}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button size="sm" variant="outline" onClick={() => { inactivityService.updateRequestStatus(req.id, 'approved'); setRequests(inactivityService.listRequests()); }}>Approuver</Button>
                      <Button size="sm" variant="destructive" onClick={() => { inactivityService.updateRequestStatus(req.id, 'rejected'); setRequests(inactivityService.listRequests()); }}>Rejeter</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default InactivityMonitor;
