import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { projectService } from "@/services/api/projectService";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "@/components/ui/use-toast";
import inactivityService from "@/services/api/inactivityService";
import { initInactivityWatch } from "@/services/inactivityWatch";
import projectTargets from "@/services/api/projectTargets";
import userRequestService, { UserCreationRequest } from "@/services/api/userRequestService";
import { ClipboardCheck, UserPlus } from "lucide-react";
import InactivityTab from "@/components/inactivity/InactivityTab";

const QCDashboard = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [pendingRequests, setPendingRequests] = useState<UserCreationRequest[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [newUserRequest, setNewUserRequest] = useState({
    fullName: '',
    email: '',
    role: 'TA',
    department: '',
    reason: ''
  });
  const [progDate, setProgDate] = useState<string>(new Date().toISOString().slice(0,10));
  const [progProjectId, setProgProjectId] = useState<string>('');
  const [progHours, setProgHours] = useState<string>('');
  const [progUnits, setProgUnits] = useState<string>('');
  const [progTasks, setProgTasks] = useState<string>('');
  const [progNotes, setProgNotes] = useState<string>('');

  useEffect(() => {
    // init daily inactivity scan (runs once)
    try { initInactivityWatch(); } catch {}
    let mounted = true;
    (async () => {
      try { const list = await projectService.getProjects(); if (mounted) setProjects(list); } catch {}
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!user?.id) return;
        const reqs = await userRequestService.getRequestsBySupervisor(user.id);
        if (mounted) setPendingRequests(reqs);
      } catch {}
    })();
    return () => { mounted = false; };
  }, [user?.id]);

  // Inactivity table (privacy: only TA name + business-day inactivity)
  const [inact, setInact] = useState<Array<{ taId: string; taName: string; inactivityBusinessDays: number }>>([]);
  useEffect(() => {
    if (!user?.id) return;
    try {
      const raw = localStorage.getItem('ta_inactivity_view_' + user.id);
      const rows = raw ? JSON.parse(raw) : [];
      setInact(Array.isArray(rows) ? rows : []);
    } catch { setInact([]); }
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key !== 'ta_inactivity_view_' + user?.id) return;
      try {
        const raw = localStorage.getItem('ta_inactivity_view_' + user?.id);
        const rows = raw ? JSON.parse(raw) : [];
        setInact(Array.isArray(rows) ? rows : []);
      } catch { setInact([]); }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [user?.id]);

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Bienvenue {user?.fullName}</h1>
          <p className="text-muted-foreground">Contrôle qualité & inspection — pilotage DGAP</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={openDialog} onOpenChange={setOpenDialog}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="mr-2 h-4 w-4" /> Demande de création d'utilisateur
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Nouvelle demande de création d'utilisateur</DialogTitle>
                <DialogDescription>Cette demande sera soumise aux administrateurs pour validation.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="grid gap-1">
                  <Label htmlFor="fullName">Nom complet *</Label>
                  <Input id="fullName" value={newUserRequest.fullName} onChange={(e) => setNewUserRequest(p => ({ ...p, fullName: e.target.value }))} placeholder="Prénom Nom" />
                </div>
                <div className="grid gap-1">
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" type="email" value={newUserRequest.email} onChange={(e) => setNewUserRequest(p => ({ ...p, email: e.target.value }))} placeholder="utilisateur@example.com" />
                </div>
                <div className="grid gap-1">
                  <Label>Rôle *</Label>
                  <Select value={(newUserRequest.role || 'TA') as any} onValueChange={(v) => setNewUserRequest(p => ({ ...p, role: v }))}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner un rôle" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TA">Agent opérationnel</SelectItem>
                      <SelectItem value="Chef de projet">Pilotage de mission</SelectItem>
                      <SelectItem value="Field">Field</SelectItem>
                      <SelectItem value="MSU">MSU</SelectItem>
                      <SelectItem value="DP/Scripting">DP/Scripting</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1">
                  <Label htmlFor="department">Département</Label>
                  <Input id="department" value={newUserRequest.department} onChange={(e) => setNewUserRequest(p => ({ ...p, department: e.target.value }))} placeholder="Département" />
                </div>
                <div className="grid gap-1">
                  <Label htmlFor="reason">Justification</Label>
                  <Input id="reason" value={newUserRequest.reason} onChange={(e) => setNewUserRequest(p => ({ ...p, reason: e.target.value }))} placeholder="Raison" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpenDialog(false)}>Annuler</Button>
                <Button onClick={async () => {
                  if (!newUserRequest.fullName || !newUserRequest.email || !newUserRequest.role) { toast({ title:'Informations incomplètes', variant:'destructive' }); return; }
                  const [firstName, ...rest] = newUserRequest.fullName.trim().split(' ');
                  const lastName = rest.join(' ') || '';
                  await userRequestService.createRequest({ firstName, lastName, email: newUserRequest.email, role: newUserRequest.role, department: newUserRequest.department || undefined, position: newUserRequest.role, requestedBy: user?.id || 'QC' } as any);
                  const refreshed = await userRequestService.getRequestsBySupervisor(user?.id || 'QC');
                  setPendingRequests(refreshed);
                  toast({ title: 'Demande envoyée', description: 'Votre demande a été soumise.' });
                  setOpenDialog(false);
                  setNewUserRequest({ fullName:'', email:'', role:'TA', department:'', reason:'' });
                }}>Soumettre</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button variant="outline" asChild>
            <Link to="/supervisor/ta">Gérer l'équipe</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/supervisor/requests">Demandes</Link>
          </Button>
          <Button asChild>
            <Link to="/reports">Rapports</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Missions à contrôler</CardTitle></CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <div className="text-sm text-muted-foreground">Aucune mission disponible.</div>
            ) : (
              <div className="space-y-2">
                {projects.slice(0,6).map(p => (
                  <div key={p.id} className="flex items-center justify-between border-b pb-2">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{p.name}</div>
                      <div className="text-xs text-muted-foreground">{p.client || '-'} • {p.status}</div>
                    </div>
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={`/projects/${p.id}`}>Ouvrir</Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Inactivité (agents)</CardTitle></CardHeader>
          <CardContent>
            <Tabs value="inact">
              <TabsList>
                <TabsTrigger value="inact">Inactivité (agents)</TabsTrigger>
              </TabsList>
              <TabsContent value="inact">
                <InactivityTab userId={user?.id} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Saisie avancement journalier</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              <div>
                <Label className="text-xs">Date</Label>
                <Input type="date" value={progDate} onChange={(e) => setProgDate(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Mission</Label>
                <Select value={(progProjectId || '') as any} onValueChange={setProgProjectId as any}>
                  <SelectTrigger><SelectValue placeholder="Choisir une mission" /></SelectTrigger>
                  <SelectContent>
                    {(projects || []).map((p: any) => (<SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label className="text-xs">Heures</Label>
                  <Input type="number" inputMode="decimal" value={progHours} onChange={(e) => setProgHours(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">Unités</Label>
                  <Input type="number" inputMode="numeric" value={progUnits} onChange={(e) => setProgUnits(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">Tâches</Label>
                  <Input type="number" inputMode="numeric" value={progTasks} onChange={(e) => setProgTasks(e.target.value)} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Note</Label>
                <Input value={progNotes} onChange={(e) => setProgNotes(e.target.value)} placeholder="Commentaire (facultatif)" />
              </div>
              <div className="flex justify-end">
                <Button onClick={async () => {
                  if (!progProjectId) { toast({ title:'Mission requise', description:'Sélectionnez une mission', variant:'destructive' }); return; }
                  const n = (v: string) => v ? Number(v) : undefined;
                  try {
                    await projectTargets.addProgress({ projectId: progProjectId, date: progDate, hours: n(progHours), units: n(progUnits), tasks: n(progTasks), notes: progNotes || undefined, enteredBy: user?.id || 'QC' } as any);
                    await projectTargets.notifyIfNeeded(progProjectId, progDate);
                    toast({ title: 'Avancement enregistré', description: 'La progression a été sauvegardée.' });
                    setProgHours(''); setProgUnits(''); setProgTasks(''); setProgNotes('');
                  } catch (e: any) {
                    toast({ title: 'Erreur', description: e?.message || 'Impossible d\'enregistrer', variant: 'destructive' });
                  }
                }}>Enregistrer</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Qualité & Alertes</CardTitle></CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">Suivez les anomalies et dépassements de quotas via le Centre d’alertes.</div>
            <div className="mt-3">
              <Button variant="outline" asChild>
                <Link to="/admin/warnings">Ouvrir le Centre d’alertes</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between"><CardTitle>Activité</CardTitle><Badge>QC</Badge></CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">Accédez à la messagerie et au journal d’activité depuis la barre supérieure.</div>
          </CardContent>
        </Card>

        {/* Demande de désactivation d'un agent */}
        <Card>
          <CardHeader><CardTitle>Demande de désactivation d'un agent</CardTitle></CardHeader>
          <CardContent>
            <div className="grid gap-3">
              <div>
                <Label className="text-xs">ID agent</Label>
                <Input placeholder="Ex: 0360" id="qc-deact-taid" />
              </div>
              <div>
                <Label className="text-xs">Motif</Label>
                <Input placeholder="Raison de la demande" id="qc-deact-reason" />
              </div>
              <div className="flex justify-end">
                <Button onClick={() => {
                  const taId = (document.getElementById('qc-deact-taid') as HTMLInputElement)?.value?.trim();
                  const reason = (document.getElementById('qc-deact-reason') as HTMLInputElement)?.value?.trim();
                  if (!taId) { toast({ title:'ID agent requis', variant:'destructive' }); return; }
                  inactivityService.requestDeactivation(taId, user?.id || 'QC', reason);
                  toast({ title: 'Demande envoyée', description: `Désactivation demandée pour l'agent ${taId}` });
                }}>Soumettre</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default QCDashboard;
