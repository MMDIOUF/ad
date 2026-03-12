import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { projectService } from "@/services/api/projectService";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "@/components/ui/use-toast";
import inactivityService from "@/services/api/inactivityService";
import { initInactivityWatch } from "@/services/inactivityWatch";
import projectTargets from "@/services/api/projectTargets";
import mockUserRequestService, { UserCreationRequest } from "@/services/api/mockUserRequestService";
import { UserPlus } from "lucide-react";
import InactivityTab from "@/components/inactivity/InactivityTab";

const RPDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<any[]>([]);
  const [inact, setInact] = useState<Array<{ taId: string; taName: string; inactivityBusinessDays: number }>>([]);
  const [pendingRequests, setPendingRequests] = useState<UserCreationRequest[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [newUserRequest, setNewUserRequest] = useState({ fullName: '', email: '', role: 'TA', department: '', reason: '' });
  const [progDate, setProgDate] = useState<string>(() => new Date().toISOString().slice(0,10));
  const [progProjectId, setProgProjectId] = useState<string>('');
  const [progHours, setProgHours] = useState<string>('');
  const [progUnits, setProgUnits] = useState<string>('');
  const [progTasks, setProgTasks] = useState<string>('');
  const [progNotes, setProgNotes] = useState<string>('');

  useEffect(() => {
    try { initInactivityWatch(); } catch {}
    let mounted = true;
    (async () => {
      try {
        const list = await projectService.getProjects();
        // Filtrer les projets où l'utilisateur est manager ou membre
        const mine = (list || []).filter((p: any) => p.managerId === user?.id || (p.members || []).includes(user?.id));
        if (mounted) setProjects(mine);
      } catch {}
    })();
    (async () => {
      try {
        if (!user?.id) return;
        const reqs = await mockUserRequestService.getRequestsBySupervisor(user.id);
        if (mounted) setPendingRequests(reqs);
      } catch {}
    })();
    return () => { mounted = false; };
  }, [user?.id]);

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
          <p className="text-muted-foreground">Tableau de bord Responsable de Projet</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={openDialog} onOpenChange={setOpenDialog}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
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
                      <SelectItem value="TA">TA</SelectItem>
                      <SelectItem value="Chef de projet">Chef de projet</SelectItem>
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
                  await mockUserRequestService.createRequest({ firstName, lastName, email: newUserRequest.email, role: newUserRequest.role, department: newUserRequest.department || undefined, position: newUserRequest.role, requestedBy: user?.id || 'RP' } as any);
                  const refreshed = await mockUserRequestService.getRequestsBySupervisor(user?.id || 'RP');
                  setPendingRequests(refreshed);
                  toast({ title: 'Demande envoyée', description: 'Votre demande a été soumise.' });
                  setOpenDialog(false);
                  setNewUserRequest({ fullName:'', email:'', role:'TA', department:'', reason:'' });
                }}>Soumettre</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button asChild>
            <Link to="/projects/new">Nouveau projet</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/projects">Mes projets</Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Projets suivis</CardTitle></CardHeader>
        <CardContent>
          {projects.length === 0 ? (
            <div className="text-sm text-muted-foreground">Aucun projet assigné pour le moment.</div>
          ) : (
            <div className="grid gap-2">
              {projects.map(p => (
                <div key={p.id} className="flex items-center justify-between border-b pb-2">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground">{p.client || '-'} • {p.status}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/projects/${p.id}`}>Ouvrir</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Inactivité TA</CardTitle></CardHeader>
        <CardContent>
          <Tabs value="inact">
            <TabsList>
              <TabsTrigger value="inact">Inactivité TA</TabsTrigger>
            </TabsList>
            <TabsContent value="inact">
              <InactivityTab userId={user?.id} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Saisie avancement journalier</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            <div>
              <Label className="text-xs">Date</Label>
              <Input type="date" value={progDate} onChange={(e) => setProgDate(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Projet</Label>
              <Select value={(progProjectId || '') as any} onValueChange={setProgProjectId}>
                <SelectTrigger><SelectValue placeholder="Choisir un projet" /></SelectTrigger>
                <SelectContent>
                  {(projects || []).map((p: any) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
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
                if (!progProjectId) { toast({ title:'Projet requis', description:'Sélectionnez un projet' , variant:'destructive' }); return; }
                const n = (v: string) => v ? Number(v) : undefined;
                try {
                  await projectTargets.addProgress({ projectId: progProjectId, date: progDate, hours: n(progHours), units: n(progUnits), tasks: n(progTasks), notes: progNotes || undefined, enteredBy: user?.id || 'RP' } as any);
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
        <CardHeader><CardTitle>Demande de désactivation TA</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-3">
            <div>
              <Label className="text-xs">ID TA</Label>
              <Input placeholder="Ex: 0360" id="rp-deact-taid" />
            </div>
            <div>
              <Label className="text-xs">Motif</Label>
              <Input placeholder="Raison de la demande" id="rp-deact-reason" />
            </div>
            <div className="flex justify-end">
              <Button onClick={() => {
                const taId = (document.getElementById('rp-deact-taid') as HTMLInputElement)?.value?.trim();
                const reason = (document.getElementById('rp-deact-reason') as HTMLInputElement)?.value?.trim();
                if (!taId) { toast({ title:'ID TA requis', variant:'destructive' }); return; }
                inactivityService.requestDeactivation(taId, user?.id || 'RP', reason);
                toast({ title: 'Demande envoyée', description: `Désactivation demandée pour TA ${taId}` });
              }}>Soumettre</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RPDashboard;
