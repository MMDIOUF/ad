import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppleCard, ActivityCard } from "@/components/ui/AppleCard";
import DynamicBadge from "@/components/common/DynamicBadge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { formatDateTime } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Composants de gestion
import UserRoleManager from "@/components/admin/UserRoleManager";
import TaskManager from "@/components/admin/TaskManager";

// Icons
import { Users, MessageSquare, UserPlus, Trash2, Bell, UserX, Check, X, PlusCircle, Edit, CheckCircle, ClipboardCheck, Download } from "lucide-react";
import userRequestService, { UserCreationRequest } from "@/services/api/userRequestService";
import activityLogService from "@/services/activityLogService";
import taskRequestService, { TaskCreationRequest } from "@/services/api/taskRequestService";
import { userService } from "@/services/api/userService";
import { taskService } from "@/services/api/taskService";
import apiClient from "@/services/api/config";
import ProjectKPIs from "@/components/projects/ProjectKPIs";
import TAPerformanceBoard from "@/components/admin/TAPerformanceBoard";

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isMaster = (user?.id === '7702') || (user?.fullName?.toLowerCase?.() === 'mouhamed diouf');

  // États pour gérer les différentes fonctionnalités
  const [activeTab, setActiveTab] = useState("overview");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [messageDeleteDialog, setMessageDeleteDialog] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);
  const [newMessageDialog, setNewMessageDialog] = useState(false);

  // État pour le nouveau message
  const [newMessage, setNewMessage] = useState({
    title: "",
    content: "",
    recipients: "all", // all, ta, supervisors
    priority: "normal"
  });

  // Liste utilisateurs affichée (vide par défaut, à remplir via l'interface Admin)
  const [users, setUsers] = useState<any[]>([]);

  // Données simulées - Demandes de création d'utilisateur
  const [userRequests, setUserRequests] = useState<UserCreationRequest[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [taskRequests, setTaskRequests] = useState<TaskCreationRequest[]>([]);
  const [liveStats, setLiveStats] = useState({
    usersTotal: 0,
    taCount: 0,
    loginsToday: 0,
    loginsLast7Days: 0,
  });
  const [complianceStats, setComplianceStats] = useState({
    security: {
      events24h: 0,
      failedAttempts24h: 0,
      duplicateCredentialsBlocked: 0,
    },
    traceability: {
      usersTotal: 0,
      qrEnrolledUsers: 0,
      faceEnrolledUsers: 0,
      enhancedProtectionUsers: 0,
    },
    availability: {
      logins24h: 0,
      p95SecOpsReactionSeconds: 0,
      uptimeScore: 0,
    },
    generatedAt: "",
  });

  const refreshLiveOverview = async () => {
    try {
      const realUsers = await userService.getUsers();
      setUsers(realUsers as any[]);
    } catch (e) {
      console.warn("Impossible de charger les utilisateurs (live):", e);
    }
    try {
      const stats = await apiClient<{
        usersTotal: number;
        taCount: number;
        loginsToday: number;
        loginsLast7Days: number;
      }>("/stats/dashboard");
      setLiveStats({
        usersTotal: Number(stats.usersTotal || 0),
        taCount: Number(stats.taCount || 0),
        loginsToday: Number(stats.loginsToday || 0),
        loginsLast7Days: Number(stats.loginsLast7Days || 0),
      });
    } catch (e) {
      console.warn("Impossible de charger les stats live:", e);
    }
    try {
      const compliance = await apiClient<any>("/stats/compliance-summary");
      setComplianceStats({
        security: compliance?.security || complianceStats.security,
        traceability: compliance?.traceability || complianceStats.traceability,
        availability: compliance?.availability || complianceStats.availability,
        generatedAt: compliance?.generatedAt || new Date().toISOString(),
      });
    } catch (e) {
      console.warn("Impossible de charger le tableau de conformité:", e);
    }
  };

  // Charger demandes et journaux
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      await refreshLiveOverview();
      try {
        const reqs = await userRequestService.getRequests();
        if (mounted) setUserRequests(reqs);
      } catch (e) {
        console.warn('Impossible de charger les demandes:', e);
      }
      try {
        const treqs = await taskRequestService.getRequests();
        if (mounted) setTaskRequests(treqs);
      } catch (e) {
        console.warn('Impossible de charger les demandes de tâches:', e);
      }
      try {
        const l = await activityLogService.getAll();
        if (mounted) setLogs(l as any);
      } catch (e) {
        console.warn('Impossible de charger les journaux:', e);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  // Messages système (vides par défaut)
  const [systemMessages, setSystemMessages] = useState<any[]>([]);

  // Export master data snapshot (users, requests, logs, etc.)
  const exportMasterData = () => {
    try {
      const payload = {
        generatedAt: new Date().toISOString(),
        by: {
          id: user?.id,
          name: user?.fullName,
          role: user?.role,
        },
        overview: {
          usersCount: (users || []).length,
          pendingUserRequests: (userRequests || []).filter(r => r.status === 'pending').length,
          taskRequestsCount: (taskRequests || []).length,
          logsCount: (logs || []).length,
        },
        users: users || [],
        userRequests: userRequests || [],
        taskRequests: taskRequests || [],
        logs: logs || [],
        systemMessages: systemMessages || [],
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `admin-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ title: 'Export généré', description: 'Le fichier JSON a été téléchargé.' });
    } catch (e: any) {
      toast({ title: 'Erreur export', description: e?.message || 'Impossible de générer l\'export', variant: 'destructive' });
    }
  };

  // Gérer la suppression d'un utilisateur
  const handleDeleteUser = async (userId: string) => {
    try {
      await userService.deleteUser(userId);
      setUsers((users || []).filter(u => u.id !== userId));
      toast({
        title: "Utilisateur supprimé",
        description: "L'utilisateur a été supprimé avec succès."
      });
    } catch (e: any) {
      toast({
        title: "Erreur",
        description: e?.message || "Impossible de supprimer l'utilisateur",
        variant: "destructive"
      });
    } finally {
      setDeleteDialogOpen(false);
      setUserToDelete(null);
    }
  };

  // Gérer l'approbation d'une demande d'utilisateur
  const handleApproveUserRequest = async (requestId: string) => {
    try {
      const approved = await userRequestService.approveRequest(requestId, user?.id || 'ADMIN');
      // Créer réellement l'utilisateur dans le système (ID unique auto-généré pour Téléopérateur)
      try {
        const created = await userService.createUser({
          email: approved.email,
          password: approved.temporaryPassword || 'ChangeMe2025!',
          fullName: `${approved.firstName} ${approved.lastName}`,
          role: approved.role as any,
          department: approved.department,
          position: approved.position,
        });
        // Injecter dans la table locale d'aperçu
        setUsers(prev => [...prev, {
          id: created.id,
          name: created.fullName,
          email: created.email,
          role: created.role,
          status: created.status,
          lastLogin: created.lastLogin || '-'
        }]);
      } catch (e) {
        console.warn('Création utilisateur (mock) échouée:', e);
      }
      // Mettre à jour la liste
      const all = await userRequestService.getRequests();
      setUserRequests(all);
      toast({ title: "Demande approuvée", description: `L'utilisateur ${approved.firstName} ${approved.lastName} a été créé.` });
      await refreshLiveOverview();
    } catch (e: any) {
      toast({ title: "Erreur", description: e?.message || 'Impossible d\'approuver', variant: 'destructive' });
    }
  };

  // Gérer le rejet d'une demande d'utilisateur
  const handleRejectUserRequest = async (requestId: string) => {
    try {
      await userRequestService.rejectRequest(requestId, user?.id || 'ADMIN', 'Décision administrateur');
      const all = await userRequestService.getRequests();
      setUserRequests(all);
      toast({ title: "Demande rejetée", description: "La demande a été rejetée." });
    } catch (e: any) {
      toast({ title: "Erreur", description: e?.message || 'Impossible de rejeter', variant: 'destructive' });
    }
  };

  // Gérer l'approbation d'une demande de création de tâche (Master/Admin)
  const handleApproveTaskRequest = async (requestId: string) => {
    try {
      // Marquer la demande comme approuvée côté service
      const approved = await taskRequestService.approveRequest(requestId, user?.id || 'ADMIN');

      // Créer la vraie tâche à partir de la demande approuvée
      await taskService.createTask({
        title: approved.title,
        description: approved.description || '',
        priority: (approved.priority || 'medium') as any,
        dueDate: approved.dueDate || undefined,
        assignedTo: approved.assignedTo || undefined,
        category: 'Administration'
      } as any);

      // Recharger la liste des demandes
      const all = await taskRequestService.getRequests();
      setTaskRequests(all);
      toast({ title: 'Demande approuvée', description: `La tâche "${approved.title}" a été créée.` });
      await refreshLiveOverview();
    } catch (e: any) {
      toast({ title: 'Erreur', description: e?.message || "Impossible d'approuver la demande.", variant: 'destructive' });
    }
  };

  // Gérer le rejet d'une demande de création de tâche (Master/Admin)
  const handleRejectTaskRequest = async (requestId: string) => {
    try {
      await taskRequestService.rejectRequest(requestId, user?.id || 'ADMIN', 'Décision administrateur');
      const all = await taskRequestService.getRequests();
      setTaskRequests(all);
      toast({ title: 'Demande rejetée', description: 'La demande de création de tâche a été rejetée.' });
    } catch (e: any) {
      toast({ title: 'Erreur', description: e?.message || "Impossible de rejeter la demande.", variant: 'destructive' });
    }
  };

  // Gérer la suppression d'un message
  const handleDeleteMessage = (messageId) => {
    setSystemMessages((systemMessages || []).filter(m => m.id !== messageId));
    toast({
      title: "Message supprimé",
      description: "Le message a été supprimé avec succès."
    });
    setMessageDeleteDialog(false);
    setMessageToDelete(null);
  };

  // Gérer l'envoi d'un nouveau message
  const handleSendMessage = () => {
    if (!newMessage.title || !newMessage.content) {
      toast({
        title: "Information incomplète",
        description: "Veuillez remplir tous les champs requis.",
        variant: "destructive"
      });
      return;
    }

    const newMessageObj = {
      id: `m${systemMessages.length + 1}`,
      title: newMessage.title,
      content: newMessage.content,
      sender: user?.fullName || "Super Admin",
      date: new Date().toISOString().split('T')[0],
      recipients: newMessage.recipients
    };

    setSystemMessages([newMessageObj, ...systemMessages]);
    
    toast({
      title: "Message envoyé",
      description: "Votre message a été envoyé avec succès."
    });
    
    setNewMessage({
      title: "",
      content: "",
      recipients: "all",
      priority: "normal"
    });
    
    setNewMessageDialog(false);
  };

  // Badges pour les statuts
  const getStatusBadge = (status) => {
    return <DynamicBadge type="status" value={status} />;
  };

  const getRecipientText = (recipients) => {
    switch (recipients) {
      case "all": return "Tous";
      case "ta": return "Agents opérationnels";
      case "supervisors": return "Superviseurs";
      default: return "Personnalisé";
    }
  };

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-8">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Espace administration
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Bonjour, {user?.fullName}
          </h1>
          <p className="text-muted-foreground max-w-2xl text-sm md:text-base leading-relaxed">
            Vue d&apos;ensemble du système de pointage et des habilitations. Les actions sensibles sont journalisées.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 justify-start md:justify-end">
          <Button onClick={() => setActiveTab("messages")}>
            <MessageSquare className="h-4 w-4 mr-2" />
            Messages
          </Button>
          <Button onClick={() => setActiveTab("users")}>
            <Users className="h-4 w-4 mr-2" />
            Utilisateurs
          </Button>
          <Button variant="outline" onClick={() => navigate('/admin/warnings')}>
            <Bell className="h-4 w-4 mr-2" />
            Alertes
          </Button>
          <Button variant="outline" onClick={() => navigate('/admin/eod-wizard')}>
            <ClipboardCheck className="h-4 w-4 mr-2" />
            Fin de journée
          </Button>
          <Button variant="outline" onClick={() => navigate('/admin/inactivity')}>
            <UserX className="h-4 w-4 mr-2" />
            Inactivité (agents)
          </Button>
          {isMaster && (
            <>
              <Button onClick={exportMasterData} variant="secondary">
                <Download className="h-4 w-4 mr-2" /> Exporter
              </Button>
              <Button onClick={() => setActiveTab('task_requests')} variant="secondary">
                <ClipboardCheck className="h-4 w-4 mr-2" /> Demandes tâches
              </Button>
            </>
          )}
        </div>
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full grid grid-cols-3 sm:grid-cols-7 gap-2 overflow-x-auto">
          <TabsTrigger value="overview">Aperçu</TabsTrigger>
          <TabsTrigger value="users">Utilisateurs</TabsTrigger>
          <TabsTrigger value="roles">Rôles</TabsTrigger>
          <TabsTrigger value="tasks">Tâches</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
          <TabsTrigger value="ta_performance">Performance agents</TabsTrigger>
          {isMaster && (
            <TabsTrigger value="task_requests">Demandes tâches</TabsTrigger>
          )}
        </TabsList>

        {/* Onglet Aperçu */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 xs:grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4 xl:gap-6">
            <Card className="min-h-[120px] shadow-card border-l-4 border-primary/80 bg-card/95 hover:bg-card transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Utilisateurs</CardTitle>
                <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Users className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold tracking-tight text-primary">{(users || []).length}</div>
                <p className="text-xs text-muted-foreground">{(users || []).filter(u => u.status === "active").length} utilisateurs actifs</p>
              </CardContent>
            </Card>

            <Card className="min-h-[120px] shadow-card border-l-4 border-emerald-500/70 bg-card/95 hover:bg-card transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Agents actifs</CardTitle>
                <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <UserPlus className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold tracking-tight text-emerald-700">{liveStats.taCount}</div>
                <p className="text-xs text-muted-foreground">Agents en activité</p>
              </CardContent>
            </Card>

            <Card className="min-h-[120px] shadow-card border-l-4 border-amber-500/70 bg-card/95 hover:bg-card transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Demandes</CardTitle>
                <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <ClipboardCheck className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold tracking-tight text-amber-700">{liveStats.loginsToday}</div>
                <p className="text-xs text-muted-foreground">Connexions aujourd&apos;hui</p>
              </CardContent>
            </Card>

            <Card className="min-h-[120px] shadow-card border-l-4 border-violet-500/70 bg-card/95 hover:bg-card transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Messages</CardTitle>
                <div className="h-8 w-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
                  <MessageSquare className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold tracking-tight text-violet-700">{liveStats.loginsLast7Days}</div>
                <p className="text-xs text-muted-foreground">Connexions 7 jours</p>
              </CardContent>
            </Card>
          </div>

          {/* KPIs Projets */}
          <ProjectKPIs />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            {/* Demandes récentes */}
            <Card>
              <CardHeader>
                <CardTitle>Demandes récentes</CardTitle>
              </CardHeader>
              <CardContent>
                {(userRequests || []).length > 0 ? (
                  <div className="space-y-4">
                    {(userRequests || []).filter(req => req.status === "pending").slice(0, 3).map((request) => (
                      <div key={request.id} className="flex items-center justify-between border-b pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{`${request.firstName} ${request.lastName}`}</p>
                            <Badge className="bg-yellow-100 text-yellow-800">En attente</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">Demandé par: {request.requestedBy}</p>
                          <p className="text-xs text-muted-foreground">Rôle: {request.role} | Date: {new Date(request.requestedAt).toISOString().split('T')[0]}</p>
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => handleApproveUserRequest(request.id)}>
                            <Check className="h-4 w-4 text-green-500" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleRejectUserRequest(request.id)}>
                            <X className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    {(userRequests || []).filter(req => req.status === "pending").length > 3 && (
                      <Button variant="outline" className="w-full" onClick={() => setActiveTab("users")}>
                        Voir toutes les demandes
                      </Button>
                    )}
                  </div>
                ) : (
                  <p className="text-center py-6 text-muted-foreground">
                    Aucune demande en attente
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Derniers messages */}
            <Card>
              <CardHeader>
                <CardTitle>Derniers messages</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {(systemMessages || []).slice(0, 3).map((message) => (
                    <div key={message.id} className="flex items-center justify-between border-b pb-2">
                      <div>
                        <p className="font-medium">{message.title}</p>
                        <p className="text-sm text-muted-foreground">
                          Destinataires: {getRecipientText(message.recipients)} | {message.date}
                        </p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => {
                        setMessageToDelete(message);
                        setMessageDeleteDialog(true);
                      }}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  ))}
                  <Button variant="outline" className="w-full" onClick={() => setActiveTab("messages")}>
                    Gérer les messages
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle>Tableau de conformité DGAP</CardTitle>
              <CardDescription>Traçabilité, sécurité et disponibilité en temps réel.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-lg border p-3 bg-background/40">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Traçabilité</p>
                  <p className="mt-1 text-sm">Comptes: <span className="font-semibold">{complianceStats.traceability.usersTotal}</span></p>
                  <p className="text-sm">QR enrôlés: <span className="font-semibold">{complianceStats.traceability.qrEnrolledUsers}</span></p>
                  <p className="text-sm">Face ID enrôlés: <span className="font-semibold">{complianceStats.traceability.faceEnrolledUsers}</span></p>
                  <p className="text-sm">Protection renforcée: <span className="font-semibold">{complianceStats.traceability.enhancedProtectionUsers}</span></p>
                </div>
                <div className="rounded-lg border p-3 bg-background/40">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Sécurité</p>
                  <p className="mt-1 text-sm">Événements 24h: <span className="font-semibold">{complianceStats.security.events24h}</span></p>
                  <p className="text-sm">Tentatives échouées 24h: <span className="font-semibold">{complianceStats.security.failedAttempts24h}</span></p>
                  <p className="text-sm">Doublons bloqués: <span className="font-semibold">{complianceStats.security.duplicateCredentialsBlocked}</span></p>
                </div>
                <div className="rounded-lg border p-3 bg-background/40">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Disponibilité</p>
                  <p className="mt-1 text-sm">Connexions 24h: <span className="font-semibold">{complianceStats.availability.logins24h}</span></p>
                  <p className="text-sm">Réactivité p95 (sec): <span className="font-semibold">{complianceStats.availability.p95SecOpsReactionSeconds}</span></p>
                  <p className="text-sm">Score uptime: <span className="font-semibold">{complianceStats.availability.uptimeScore}%</span></p>
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Dernière mise à jour: {complianceStats.generatedAt ? formatDateTime(complianceStats.generatedAt) : "—"}
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Onglet Utilisateurs */}
        <TabsContent value="users" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Gestion des utilisateurs</h2>
            <Button onClick={() => navigate('/admin/user-management')}>
              <UserPlus className="h-4 w-4 mr-2" />
              Nouvel utilisateur
            </Button>
          </div>

          {/* Liste des utilisateurs */}
          <Card>
            <CardHeader>
              <CardTitle>Utilisateurs ({(users || []).length})</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[120px]">ID</TableHead>
                    <TableHead>Nom</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Rôle</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Dernière connexion</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(users || []).map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-mono">{u.id}</TableCell>
                      <TableCell className="font-medium">{u.fullName || u.full_name || u.name}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>{u.role}</TableCell>
                      <TableCell>{getStatusBadge(u.status)}</TableCell>
                      <TableCell>{u.lastLogin}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setUserToDelete(u);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Demandes de création d'utilisateur */}
          <Card>
            <CardHeader>
              <CardTitle>Demandes de création d'utilisateurs</CardTitle>
            </CardHeader>
            <CardContent>
              {(userRequests || []).length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nom</TableHead>
                      <TableHead>Rôle</TableHead>
                      <TableHead>Demandé par</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(userRequests || []).map((req) => (
                      <TableRow key={req.id}>
                        <TableCell className="font-medium">{`${req.firstName} ${req.lastName}`}</TableCell>
                        <TableCell>{req.role}</TableCell>
                        <TableCell>{req.requestedBy}</TableCell>
                        <TableCell>{new Date(req.requestedAt).toISOString().split('T')[0]}</TableCell>
                        <TableCell>{getStatusBadge(req.status)}</TableCell>
                        <TableCell className="text-right">
                          {req.status === "pending" && (
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="sm" onClick={() => handleApproveUserRequest(req.id)}>
                                <Check className="h-4 w-4 text-green-500" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => handleRejectUserRequest(req.id)}>
                                <X className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center py-6 text-muted-foreground">
                  Aucune demande de création d'utilisateur
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Onglet Rôles */}
        <TabsContent value="roles" className="space-y-6">
          <UserRoleManager />
        </TabsContent>

        {/* Onglet Tâches */}
        <TabsContent value="tasks" className="space-y-6">
          <TaskManager />
        </TabsContent>

        {/* Onglet Performance TA */}
        <TabsContent value="ta_performance" className="space-y-6">
          <TAPerformanceBoard />
        </TabsContent>

        {/* Onglet Demandes de tâches (Master) */}
        {isMaster && (
          <TabsContent value="task_requests" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Demandes de création de tâches</CardTitle>
              </CardHeader>
              <CardContent>
                {(taskRequests || []).length === 0 ? (
                  <p className="text-center text-muted-foreground py-6">Aucune demande</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Titre</TableHead>
                        <TableHead>Priorité</TableHead>
                        <TableHead>Échéance</TableHead>
                        <TableHead>Assigné à</TableHead>
                        <TableHead>Demandé par</TableHead>
                        <TableHead>Statut</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(taskRequests || []).map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="font-medium">{r.title}</TableCell>
                          <TableCell>{r.priority}</TableCell>
                          <TableCell>{r.dueDate || '-'}</TableCell>
                          <TableCell>{r.assignedTo || '-'}</TableCell>
                          <TableCell>{r.requestedByName || r.requestedBy}</TableCell>
                          <TableCell>
                            <Badge className={r.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : r.status === 'approved' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                              {r.status === 'pending' ? 'En attente' : r.status === 'approved' ? 'Approuvée' : 'Rejetée'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {r.status === 'pending' ? (
                              <div className="flex justify-end gap-1">
                                <Button variant="ghost" size="sm" onClick={() => handleApproveTaskRequest(r.id)}>
                                  <Check className="h-4 w-4 text-green-500" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => handleRejectTaskRequest(r.id)}>
                                  <X className="h-4 w-4 text-red-500" />
                                </Button>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Onglet Messages */}
        <TabsContent value="messages" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Gestion des messages</h2>
            {(user?.role === 'Super Admin' || user?.role === 'Admin') && (
              <Button onClick={() => setNewMessageDialog(true)}>
                <PlusCircle className="h-4 w-4 mr-2" />
                Nouveau message
              </Button>
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Messages système</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Titre</TableHead>
                    <TableHead>Contenu</TableHead>
                    <TableHead>Expéditeur</TableHead>
                    <TableHead>Destinataires</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(systemMessages || []).map((msg) => (
                    <TableRow key={msg.id}>
                      <TableCell className="font-medium">{msg.title}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{msg.content}</TableCell>
                      <TableCell>{msg.sender}</TableCell>
                      <TableCell>{getRecipientText(msg.recipients)}</TableCell>
                      <TableCell>{msg.date}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                          {(user?.role === 'Super Admin' || user?.role === 'Admin') && (
                            <Button variant="ghost" size="sm" onClick={() => { setMessageToDelete(msg); setMessageDeleteDialog(true); }}>
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>

      {/* Journal des connexions */}
      <div className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle>Journal des connexions</CardTitle>
            <CardDescription>Connexions et déconnexions récentes</CardDescription>
          </CardHeader>
          <CardContent>
            {(logs || []).length === 0 ? (
              <p className="text-muted-foreground">Aucun journal pour le moment.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Utilisateur</TableHead>
                    <TableHead>Rôle</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Device</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(logs || []).slice(0, 10).map((l) => (
                    <TableRow key={l.id}>
                      <TableCell>{formatDateTime(l.timestamp)}</TableCell>
                      <TableCell>{l.userName} ({l.userId})</TableCell>
                      <TableCell>{l.userRole}</TableCell>
                      <TableCell>{l.action === 'login' ? 'Connexion' : 'Déconnexion'}</TableCell>
                      <TableCell className="truncate max-w-[280px]">{l.deviceInfo || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Dialogue de confirmation de suppression d'utilisateur */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => userToDelete && handleDeleteUser(userToDelete.id)} className="bg-red-600 hover:bg-red-700">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialogue de confirmation de suppression de message */}
      <AlertDialog open={messageDeleteDialog} onOpenChange={setMessageDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer ce message ? Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => messageToDelete && handleDeleteMessage(messageToDelete.id)} className="bg-red-600 hover:bg-red-700">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialogue de création de message */}
      <Dialog open={newMessageDialog} onOpenChange={setNewMessageDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer un nouveau message</DialogTitle>
            <DialogDescription>
              Créez un nouveau message à envoyer aux utilisateurs.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Titre</Label>
              <Input id="title" value={newMessage.title} onChange={(e) => setNewMessage({ ...newMessage, title: e.target.value })} placeholder="Titre du message" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="content">Contenu</Label>
              <Textarea id="content" value={newMessage.content} onChange={(e) => setNewMessage({ ...newMessage, content: e.target.value })} placeholder="Contenu du message" rows={4} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="recipients">Destinataires</Label>
              <Select value={newMessage.recipients} onValueChange={(value) => setNewMessage({ ...newMessage, recipients: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez les destinataires" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="ta">Agents opérationnels</SelectItem>
                  <SelectItem value="supervisors">Superviseurs</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewMessageDialog(false)}>Annuler</Button>
            <Button onClick={handleSendMessage}>Envoyer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default AdminDashboard;
