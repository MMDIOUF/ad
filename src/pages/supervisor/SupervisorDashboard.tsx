import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { PlusCircle, UserPlus, MessageSquare, User, ClipboardCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";
import userRequestService, { UserCreationRequest } from "@/services/api/userRequestService";
import supervisorTaService from "@/services/api/supervisorTaService";
import { projectService } from "@/services/api/projectService";
import projectTargets from "@/services/api/projectTargets";
import inactivityService from "@/services/api/inactivityService";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import InactivityTab from "@/components/inactivity/InactivityTab";
import { initInactivityWatch } from "@/services/inactivityWatch";

const SupervisorDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState(false);
  
  // État pour le formulaire de demande de création d'utilisateur
  const [newUserRequest, setNewUserRequest] = useState({
    fullName: '',
    email: '',
    role: 'TA', // Par défaut TA
    department: '',
    reason: ''
  });

  // Demandes réelles (stockées localement via service)
  const [pendingRequests, setPendingRequests] = useState<UserCreationRequest[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [taCount, setTaCount] = useState(0);
  const [projects, setProjects] = useState<any[]>([]);
  const [inact, setInact] = useState<Array<{ taId: string; taName: string; inactivityBusinessDays: number }>>([]);
  const [progDate, setProgDate] = useState<string>(() => new Date().toISOString().slice(0,10));
  const [progProjectId, setProgProjectId] = useState<string>('');
  const [progHours, setProgHours] = useState<string>('');
  const [progUnits, setProgUnits] = useState<string>('');
  const [progTasks, setProgTasks] = useState<string>('');
  const [progNotes, setProgNotes] = useState<string>('');

  useEffect(() => {
    try { initInactivityWatch(); } catch {}
    let mounted = true;
    // Charger les demandes du superviseur connecté
    const load = async () => {
      try {
        if (!user?.id) return;
        const reqs = await userRequestService.getRequestsBySupervisor(user.id);
        if (mounted) setPendingRequests(reqs);
        // Charger le nombre de TA assignés
        try {
          const assigned = await supervisorTaService.getAssignedTAIds(user.id);
          if (mounted) setTaCount(assigned.length);
        } catch {}
        // Charger les projets pour la saisie d'avancement
        try {
          const list = await projectService.getProjects();
          if (mounted) setProjects(list);
        } catch {}
      } catch {}
    };
    load();
    return () => { mounted = false; };
  }, [user?.id]);

  // Per-user inactivity view (privacy: only TA name + business-day inactivity)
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

  useEffect(() => {
    if (!user?.id) return;
    try {
      const key = `admin_messages_${user.id}`;
      const saved = localStorage.getItem(key);
      if (!saved) { setUnreadMessages(0); return; }
      const parsed = JSON.parse(saved);
      const msgs = Array.isArray(parsed.messages) ? parsed.messages : [];
      const visible = msgs.filter((m: any) => !m.isDeleted && (!m.visibleTo || m.visibleTo.includes(user.id)));
      const unread = visible.filter((m: any) => !m.read).length;
      setUnreadMessages(unread);
    } catch { setUnreadMessages(0); }
  }, [user?.id]);

  // Gestion du formulaire
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewUserRequest(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Soumission de la demande
  const handleSubmitRequest = async () => {
    if (!newUserRequest.fullName || !newUserRequest.email || !newUserRequest.role) {
      toast({
        title: "Informations incomplètes",
        description: "Veuillez remplir tous les champs obligatoires.",
        variant: "destructive"
      });
      return;
    }

    try {
      const [firstName, ...rest] = newUserRequest.fullName.trim().split(' ');
      const lastName = rest.join(' ') || '';
      await userRequestService.createRequest({
        firstName,
        lastName,
        email: newUserRequest.email,
        role: newUserRequest.role,
        department: newUserRequest.department || undefined,
        position: newUserRequest.role,
        requestedBy: user?.id || 'SUP',
      } as any);
      const refreshed = await userRequestService.getRequestsBySupervisor(user?.id || 'SUP');
      setPendingRequests(refreshed);
      toast({ title: 'Demande envoyée', description: 'Votre demande a été soumise pour validation.' });
      setNewUserRequest({ fullName: '', email: '', role: 'TA', department: '', reason: '' });
      setOpenDialog(false);
    } catch (e: any) {
      toast({ title: 'Erreur', description: e?.message || 'Impossible de soumettre la demande', variant: 'destructive' });
    }
  };

  // Statut des demandes
  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-800 border-yellow-200">En attente</Badge>;
      case 'approved':
        return <Badge className="bg-green-50 text-green-800 border-green-200">Approuvée</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejetée</Badge>;
      default:
        return <Badge variant="outline">Inconnue</Badge>;
    }
  };

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-8">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Supervision
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Bonjour, {user?.fullName}</h1>
          <p className="text-muted-foreground text-sm md:text-base max-w-2xl leading-relaxed">
            Pilotage des équipes, demandes et activités. Les décisions d&apos;habilitation relèvent de l&apos;administration centrale.
          </p>
        </div>
        
        <Dialog open={openDialog} onOpenChange={setOpenDialog}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="mr-2 h-4 w-4" />
              Demande de création d'utilisateur
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Nouvelle demande de création d'utilisateur</DialogTitle>
              <DialogDescription>
                Cette demande sera soumise aux administrateurs pour validation.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="fullName">Nom complet *</Label>
                <Input 
                  id="fullName" 
                  name="fullName"
                  value={newUserRequest.fullName}
                  onChange={handleInputChange}
                  placeholder="Prénom Nom" 
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email *</Label>
                <Input 
                  id="email" 
                  name="email"
                  type="email" 
                  value={newUserRequest.email}
                  onChange={handleInputChange}
                  placeholder="utilisateur@example.com" 
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="role">Rôle *</Label>
                <Select 
                  name="role" 
                  value={newUserRequest.role}
                  onValueChange={(value) => setNewUserRequest(prev => ({ ...prev, role: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un rôle" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TA">Agent opérationnel</SelectItem>
                    <SelectItem value="Chef de projet">Pilotage de mission</SelectItem>
                    <SelectItem value="Field">Field</SelectItem>
                    <SelectItem value="MSU">MSU</SelectItem>
                    <SelectItem value="DP/Scripting">DP/Scripting</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="department">Département</Label>
                <Input 
                  id="department" 
                  name="department"
                  value={newUserRequest.department}
                  onChange={handleInputChange}
                  placeholder="Département" 
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="reason">Justification</Label>
                <Input 
                  id="reason" 
                  name="reason"
                  value={newUserRequest.reason}
                  onChange={handleInputChange}
                  placeholder="Raison de la création de ce compte" 
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpenDialog(false)}>Annuler</Button>
              <Button onClick={handleSubmitRequest}>Soumettre la demande</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      
      <div className="grid grid-cols-1 xs:grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4 xl:gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Agents sous ma responsabilité</CardTitle>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              className="h-4 w-4 text-muted-foreground"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{taCount}</div>
            <p className="text-xs text-muted-foreground">agents rattachés</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inactivité (agents)</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value="inact">
              <TabsList>
                <TabsTrigger value="inact">Suivi inactivité</TabsTrigger>
              </TabsList>
              <TabsContent value="inact">
                <InactivityTab userId={user?.id} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Messages non lus</CardTitle>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              className="h-4 w-4 text-muted-foreground"
            >
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{unreadMessages}</div>
            <p className="text-xs text-muted-foreground">Messages en attente</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Demandes en attente</CardTitle>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              className="h-4 w-4 text-muted-foreground"
            >
              <path d="M12 2v20m-8-8h16" />
            </svg>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingRequests.filter(r => r.status === 'pending').length}</div>
            <p className="text-xs text-muted-foreground">En attente de validation</p>
          </CardContent>
        </Card>
      </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Liste des agents sous ma responsabilité</CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link to="/supervisor/ta">
                <User className="h-4 w-4 mr-2" />
                Gérer l'équipe
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="text-center text-muted-foreground py-4">Aucun agent rattaché pour le moment.</div>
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
                <Label className="text-xs">Mission</Label>
                <Select value={(progProjectId || '') as any} onValueChange={setProgProjectId}>
                  <SelectTrigger><SelectValue placeholder="Choisir une mission" /></SelectTrigger>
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
                  if (!progProjectId) { toast({ title:'Mission requise', description:'Sélectionnez une mission' , variant:'destructive' }); return; }
                  const n = (v: string) => v ? Number(v) : undefined;
                  try {
                    await projectTargets.addProgress({
                      projectId: progProjectId,
                      date: progDate,
                      hours: n(progHours),
                      units: n(progUnits),
                      tasks: n(progTasks),
                      notes: progNotes || undefined,
                      enteredBy: user?.id || 'SUP'
                    });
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
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Objectifs journaliers</CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link to="/supervisor/targets">
                <ClipboardCheck className="h-4 w-4 mr-2" />
                Gérer objectifs
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">Définissez les cibles quotidiennes par mission et par mois, puis suivez l'atteinte.</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Demandes de création d'utilisateurs</CardTitle>
            <Badge className="ml-2">{pendingRequests.filter(req => req.status === 'pending').length} en attente</Badge>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pendingRequests.length > 0 ? (
                pendingRequests.map((request) => (
                  <div key={request.id} className="flex items-center justify-between border-b pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{request.firstName} {request.lastName}</p>
                        {getStatusBadge(request.status)}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <p>Rôle: {request.role}</p>
                        <p>•</p>
                        <p>Date: {new Date(request.requestedAt).toISOString().split('T')[0]}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      <ClipboardCheck className="h-4 w-4 mr-2" />
                      Détails
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  Aucune demande de création d'utilisateur
                </div>
              )}
            </div>
            <Button className="w-full mt-4" variant="outline" onClick={() => setOpenDialog(true)}>
              <UserPlus className="h-4 w-4 mr-2" />
              Nouvelle demande
            </Button>
          </CardContent>
        </Card>

        {/* Demande de désactivation d'un agent */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Demande de désactivation d'un agent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              <div>
                <Label className="text-xs">ID agent</Label>
                <Input placeholder="Ex: 0360" id="deact-taid" />
              </div>
              <div>
                <Label className="text-xs">Motif</Label>
                <Input placeholder="Raison de la demande" id="deact-reason" />
              </div>
              <div className="flex justify-end">
                <Button onClick={() => {
                  const taId = (document.getElementById('deact-taid') as HTMLInputElement)?.value?.trim();
                  const reason = (document.getElementById('deact-reason') as HTMLInputElement)?.value?.trim();
                  if (!taId) { toast({ title:'ID agent requis', variant:'destructive' }); return; }
                  inactivityService.requestDeactivation(taId, user?.id || 'SUP', reason);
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

export default SupervisorDashboard;
