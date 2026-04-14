import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Plus, 
  Filter, 
  Calendar, 
  MessageSquare, 
  AlertCircle, 
  CheckCircle, 
  Circle,
  Clock3,
  ShieldCheck,
  BriefcaseBusiness
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { taskService } from "@/services/api/taskService";
import mockTaskRequestService from "@/services/api/mockTaskRequestService";
import { toast } from "@/components/ui/use-toast";
import { userService } from "@/services/api/userService";

// Interface pour les tâches
interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate?: string;
  assignedTo?: string;
  project: string;
  category?: string;
}

const TasksPage = () => {
  const { user } = useAuth();
  const canCreateTask = user && (
    user.role === 'Super Admin' ||
    user.role === 'Admin' ||
    user.role === 'Superviseur' ||
    user.role === 'Quality Control'
  );
  const canAssignTask = user && (user.role === 'Superviseur' || user.role === 'Quality Control');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewTaskDialog, setShowNewTaskDialog] = useState(false);
  const [showFilterDialog, setShowFilterDialog] = useState(false);
  const [showTaskDetailDialog, setShowTaskDetailDialog] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [assignUserId, setAssignUserId] = useState("");
  const [allUsers, setAllUsers] = useState<{ id: string; fullName: string; email?: string; role?: string }[]>([]);
  const assignableUsers = useMemo(() => allUsers.filter(u => ['Téléopérateur','Superviseur','Quality Control'].includes(u.role || '')), [allUsers]);

  // Nouveau formulaire de tâche
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    priority: "medium",
    dueDate: "",
    project: "",
    category: "Rapport",
    assignedTo: ""
  });

  // Demande de création de tâche (Superviseur)
  const [showRequestDialog, setShowRequestDialog] = useState(false);
  const [requestForm, setRequestForm] = useState({
    title: "",
    description: "",
    priority: "medium",
    dueDate: "",
    assignedTo: "",
  });
  // Filtres
  const [filters, setFilters] = useState({
    status: [] as string[],
    priority: [] as string[],
    category: [] as string[],
  });
  const [quickStatus, setQuickStatus] = useState<'all' | 'pending' | 'in_progress' | 'completed' | 'cancelled'>('all');
  // Charger les tâches
  useEffect(() => {
    // Charger la liste complète des utilisateurs pour l'assignation
    const loadUsers = async () => {
      try {
        if (!canAssignTask) {
          setAllUsers([]);
          return;
        }
        const users = await userService.getUsers();
        setAllUsers(users as any);
      } catch (e) {
        setAllUsers([]);
      }
    };
    loadUsers();

    const fetchTasks = async () => {
      setIsLoading(true);
      try {
        const response = await taskService.getTasks();
        const mapped = (response.tasks as any[]).map((t: any) => ({
          project: t.project ?? "",
          category: t.category,
          ...t,
        }));
        setTasks(mapped as Task[]);
      } catch (error) {
        console.error("Erreur lors du chargement des tâches:", error);
        toast({
          title: "Erreur",
          description: "Impossible de charger les tâches.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchTasks();
  }, []);

  // Soumettre une demande de création de tâche (Superviseur)
  const handleSubmitTaskRequest = async () => {
    if (!requestForm.title.trim()) {
      toast({ title: "Erreur", description: "Le titre de la tâche est requis.", variant: "destructive" });
      return;
    }
    try {
      await mockTaskRequestService.submitRequest({
        title: requestForm.title,
        description: requestForm.description,
        priority: requestForm.priority as any,
        dueDate: requestForm.dueDate || undefined,
        assignedTo: requestForm.assignedTo || undefined,
        requestedBy: user?.id || "",
        requestedByName: user?.fullName || "",
      });
      toast({ title: "Demande envoyée", description: "Votre demande de création de tâche a été transmise à l'administrateur." });
      setShowRequestDialog(false);
      setRequestForm({ title: "", description: "", priority: "medium", dueDate: "", assignedTo: "" });
    } catch (e) {
      toast({ title: "Erreur", description: "Impossible d'envoyer la demande.", variant: "destructive" });
    }
  };

  // Filtrer les tâches
  const filteredTasks = tasks.filter(task => {
    // Recherche textuelle
    const matchesSearch = 
      searchQuery === "" || 
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (task.project?.toLowerCase() || "").includes(searchQuery.toLowerCase());

    // Filtres de statut
    const matchesStatus = 
      filters.status.length === 0 || 
      filters.status.includes(task.status);

    // Filtres de priorité
    const matchesPriority = 
      filters.priority.length === 0 || 
      filters.priority.includes(task.priority);

    // Filtres de catégorie
    const matchesCategory = 
      filters.category.length === 0 || 
      (task.category && filters.category.includes(task.category));

    const matchesQuickStatus = quickStatus === 'all' || task.status === quickStatus;
    return matchesSearch && matchesStatus && matchesPriority && matchesCategory && matchesQuickStatus;
  });

  const stats = useMemo(() => {
    const total = tasks.length;
    const pending = tasks.filter(t => t.status === "pending").length;
    const inProgress = tasks.filter(t => t.status === "in_progress").length;
    const completed = tasks.filter(t => t.status === "completed").length;
    return { total, pending, inProgress, completed };
  }, [tasks]);

  // Gérer la création d'une nouvelle tâche
  const handleCreateTask = async () => {
    if (!newTask.title.trim()) {
      toast({
        title: "Erreur",
        description: "Le titre de la tâche est requis.",
        variant: "destructive",
      });
      return;
    }

    try {
      const createdTask = await taskService.createTask({
        ...newTask,
        priority: newTask.priority as any,
        assignedTo: newTask.assignedTo || undefined,
      });

      const mappedCreated: Task = {
        id: (createdTask as any).id,
        title: (createdTask as any).title,
        description: (createdTask as any).description,
        status: (createdTask as any).status,
        priority: (createdTask as any).priority,
        dueDate: (createdTask as any).dueDate,
        assignedTo: (createdTask as any).assignedTo,
        project: (createdTask as any).project ?? "",
        category: (createdTask as any).category,
      };

      setTasks([mappedCreated, ...tasks]);
      
      toast({
        title: "Tâche créée",
        description: "La nouvelle tâche a été créée avec succès.",
      });
      
      // Réinitialiser le formulaire et fermer la boîte de dialogue
      setNewTask({
        title: "",
        description: "",
        priority: "medium",
        dueDate: "",
        project: "",
        category: "Rapport",
        assignedTo: "",
      });
      setShowNewTaskDialog(false);
    } catch (error) {
      console.error("Erreur lors de la création de la tâche:", error);
      toast({
        title: "Erreur",
        description: "Impossible de créer la tâche.",
        variant: "destructive",
      });
    }
  };

  // Gérer la mise à jour du statut d'une tâche
  const handleStatusChange = async (taskId: string, newStatus: 'pending' | 'in_progress' | 'completed' | 'cancelled') => {
    try {
      const updatedTask = await taskService.updateTaskStatus(taskId, newStatus);
      setTasks(tasks.map(task =>
        task.id === taskId ? { ...task, status: (updatedTask as any).status || newStatus } : task
      ));
      toast({
        title: "Statut mis à jour",
        description: `La tâche a été marquée comme ${getStatusText(newStatus)}.`,
      });
    } catch (error) {
      console.error("Erreur lors de la mise à jour du statut:", error);
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour le statut.",
        variant: "destructive",
      });
    }
  };

  // Afficher les détails d'une tâche
  const showTaskDetails = (task: Task) => {
    setSelectedTask(task);
    setShowTaskDetailDialog(true);
  };

  // Obtenir le texte du statut
  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return "À faire";
      case 'in_progress': return "En cours";
      case 'completed': return "Terminée";
      case 'cancelled': return "Annulée";
      default: return "Inconnu";
    }
  };

  // Obtenir un badge pour la priorité
  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'low':
        return <Badge className="bg-primary/10 text-primary">Basse</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-100 text-yellow-800">Moyenne</Badge>;
      case 'high':
        return <Badge className="bg-orange-100 text-orange-800">Haute</Badge>;
      case 'urgent':
        return <Badge className="bg-red-100 text-red-800">Urgente</Badge>;
      default:
        return <Badge variant="outline">Inconnue</Badge>;
    }
  };

  // Obtenir l'icône de statut
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Circle className="h-5 w-5 text-slate-400" />;
      case 'in_progress':
        return <Circle className="h-5 w-5 text-primary" />;
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'cancelled':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Circle className="h-5 w-5" />;
    }
  };

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 rounded-xl border bg-card p-4 md:p-5">
        <div className="flex justify-between items-start flex-wrap gap-3 min-w-0">
          <div>
            <h1 className="text-3xl font-bold">Pilotage des tâches</h1>
            <p className="text-muted-foreground">Suivi opérationnel des actions, affectations et échéances de service.</p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            DGAP — Suivi des opérations
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">Total</p><p className="text-2xl font-semibold">{stats.total}</p></CardContent></Card>
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">A faire</p><p className="text-2xl font-semibold">{stats.pending}</p></CardContent></Card>
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">En cours</p><p className="text-2xl font-semibold">{stats.inProgress}</p></CardContent></Card>
          <Card><CardContent className="p-3"><p className="text-xs uppercase tracking-wide text-muted-foreground">Terminées</p><p className="text-2xl font-semibold">{stats.completed}</p></CardContent></Card>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4 flex-wrap gap-2 min-w-0">
        <div className="flex gap-2 flex-wrap">
          <Button variant={quickStatus === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setQuickStatus('all')}>
            <BriefcaseBusiness className="h-4 w-4 mr-1" /> Toutes
          </Button>
          <Button variant={quickStatus === 'pending' ? 'default' : 'outline'} size="sm" onClick={() => setQuickStatus('pending')}>
            <Clock3 className="h-4 w-4 mr-1" /> A faire
          </Button>
          <Button variant={quickStatus === 'in_progress' ? 'default' : 'outline'} size="sm" onClick={() => setQuickStatus('in_progress')}>
            <Circle className="h-4 w-4 mr-1" /> En cours
          </Button>
          <Button variant={quickStatus === 'completed' ? 'default' : 'outline'} size="sm" onClick={() => setQuickStatus('completed')}>
            <CheckCircle className="h-4 w-4 mr-1" /> Terminées
          </Button>
        </div>
        <div className="flex gap-2">
          {canCreateTask && (
            <Button onClick={() => setShowNewTaskDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle tâche
            </Button>
          )}
          {(user?.role === 'Superviseur' || user?.role === 'Quality Control') && (
            <Button onClick={() => setShowRequestDialog(true)}>
              <Plus className="h-4 w-4 mr-2" /> Demander création tâche
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        <div className="relative flex-1 min-w-0">
          <Input
            placeholder="Rechercher des tâches..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground"
          >
            <circle cx="11" cy="11" r="8"></circle>
            <path d="M21 21l-4.3-4.3"></path>
          </svg>
        </div>
        <Button variant="outline" onClick={() => setShowFilterDialog(true)}>
          <Filter className="h-4 w-4 mr-2" />
          Filtres
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
        </div>
      ) : filteredTasks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center h-64">
            <div className="rounded-full bg-muted p-3 mb-4">
              <CheckCircle className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold">Aucune tâche trouvée</h3>
            <p className="text-muted-foreground text-center max-w-xs mt-1">
              {searchQuery || Object.values(filters).some(f => f.length > 0)
                ? "Essayez de modifier vos filtres ou votre recherche."
                : "Vous n'avez pas encore de tâches. Créez-en une nouvelle pour commencer."}
            </p>
            {canCreateTask && !(searchQuery || Object.values(filters).some(f => f.length > 0)) && (
              <Button
                className="mt-4"
                onClick={() => setShowNewTaskDialog(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Nouvelle tâche
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              className="border rounded-lg hover:bg-muted/50 transition-colors animate-fade-in"
              onClick={() => showTaskDetails(task)}
            >
              <div className="p-4">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
                      handleStatusChange(task.id, newStatus);
                    }}
                    className="flex-shrink-0"
                  >
                    {getStatusIcon(task.status)}
                  </button>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium">{task.title}</h3>
                        <p className="text-sm text-muted-foreground">{task.description.length > 100 ? `${task.description.substring(0, 100)}...` : task.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {getPriorityBadge(task.priority)}
                        <Badge variant="outline">{task.category || 'Non catégorisée'}</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 mt-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>Échéance: {task.dueDate || 'Non définie'}</span>
                      </div>
                      <div>Projet: {task.project || 'Non défini'}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dialogue pour nouvelle tâche */}
      {canCreateTask && (
      <Dialog open={showNewTaskDialog} onOpenChange={setShowNewTaskDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Créer une nouvelle tâche</DialogTitle>
            <DialogDescription>
              Remplissez les détails pour créer une nouvelle tâche.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Titre*</Label>
              <Input
                id="title"
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                placeholder="Titre de la tâche"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                placeholder="Description détaillée de la tâche"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="priority">Priorité</Label>
                <Select
                  value={newTask.priority}
                  onValueChange={(value) => setNewTask({ ...newTask, priority: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Basse</SelectItem>
                    <SelectItem value="medium">Moyenne</SelectItem>
                    <SelectItem value="high">Haute</SelectItem>
                    <SelectItem value="urgent">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="dueDate">Date d'échéance</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={newTask.dueDate}
                  onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="project">Projet</Label>
                <Input
                  id="project"
                  value={newTask.project}
                  onChange={(e) => setNewTask({ ...newTask, project: e.target.value })}
                  placeholder="Nom du projet"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="category">Catégorie</Label>
                <Select
                  value={newTask.category}
                  onValueChange={(value) => setNewTask({ ...newTask, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Rapport">Rapport</SelectItem>
                    <SelectItem value="Réunion">Réunion</SelectItem>
                    <SelectItem value="Site web">Site web</SelectItem>
                    <SelectItem value="Administration">Administration</SelectItem>
                    <SelectItem value="Équipe">Équipe</SelectItem>
                    <SelectItem value="Autre">Autre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewTaskDialog(false)}>Annuler</Button>
            <Button onClick={handleCreateTask}>Créer la tâche</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      )}

      {/* Dialogue demande de création de tâche (Superviseur) */}
      {(user?.role === 'Superviseur' || user?.role === 'Quality Control') && (
      <Dialog open={showRequestDialog} onOpenChange={setShowRequestDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Demander la création d'une tâche</DialogTitle>
            <DialogDescription>
              Renseignez les informations de la tâche. Votre demande sera envoyée à l'administrateur pour validation.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="req-title">Titre*</Label>
              <Input id="req-title" value={requestForm.title} onChange={(e) => setRequestForm({ ...requestForm, title: e.target.value })} placeholder="Titre de la tâche" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="req-description">Description</Label>
              <Textarea id="req-description" value={requestForm.description} onChange={(e) => setRequestForm({ ...requestForm, description: e.target.value })} placeholder="Description détaillée" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="req-priority">Priorité</Label>
                <Select value={requestForm.priority} onValueChange={(value) => setRequestForm({ ...requestForm, priority: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Basse</SelectItem>
                    <SelectItem value="medium">Moyenne</SelectItem>
                    <SelectItem value="high">Haute</SelectItem>
                    <SelectItem value="urgent">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="req-due">Date d'échéance</Label>
                <Input id="req-due" type="date" value={requestForm.dueDate} onChange={(e) => setRequestForm({ ...requestForm, dueDate: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="req-assigned">Assigner à (optionnel)</Label>
              <Select value={requestForm.assignedTo || 'none'} onValueChange={(value) => setRequestForm({ ...requestForm, assignedTo: value === 'none' ? '' : value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un utilisateur" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Non assigné</SelectItem>
                  {assignableUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.fullName} ({user.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRequestDialog(false)}>Annuler</Button>
            <Button onClick={handleSubmitTaskRequest}>Envoyer la demande</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      )}

      {/* Dialogue pour les filtres */}
      <Dialog open={showFilterDialog} onOpenChange={setShowFilterDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Filtres</DialogTitle>
            <DialogDescription>
              Filtrez vos tâches selon différents critères.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Statut</Label>
              <div className="flex flex-wrap gap-2">
                {['pending', 'in_progress', 'completed', 'cancelled'].map((status) => (
                  <Badge
                    key={status}
                    variant={filters.status.includes(status) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => {
                      setFilters(prev => ({
                        ...prev,
                        status: prev.status.includes(status)
                          ? prev.status.filter(s => s !== status)
                          : [...prev.status, status]
                      }));
                    }}
                  >
                    {getStatusText(status)}
                  </Badge>
                ))}
              </div>
            </div>
            
            <div className="grid gap-2">
              <Label>Priorité</Label>
              <div className="flex flex-wrap gap-2">
                {['low', 'medium', 'high', 'urgent'].map((priority) => (
                  <Badge
                    key={priority}
                    variant={filters.priority.includes(priority) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => {
                      setFilters(prev => ({
                        ...prev,
                        priority: prev.priority.includes(priority)
                          ? prev.priority.filter(p => p !== priority)
                          : [...prev.priority, priority]
                      }));
                    }}
                  >
                    {priority === 'low' ? 'Basse' :
                      priority === 'medium' ? 'Moyenne' :
                        priority === 'high' ? 'Haute' : 'Urgente'}
                  </Badge>
                ))}
              </div>
            </div>
            
            <div className="grid gap-2">
              <Label>Catégorie</Label>
              <div className="flex flex-wrap gap-2">
                {['Rapport', 'Réunion', 'Site web', 'Administration', 'Équipe', 'Autre'].map((category) => (
                  <Badge
                    key={category}
                    variant={filters.category.includes(category) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => {
                      setFilters(prev => ({
                        ...prev,
                        category: prev.category.includes(category)
                          ? prev.category.filter(c => c !== category)
                          : [...prev.category, category]
                      }));
                    }}
                  >
                    {category}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setFilters({ status: [], priority: [], category: [] })}
            >
              Réinitialiser
            </Button>
            <Button onClick={() => setShowFilterDialog(false)}>Appliquer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialogue pour les détails d'une tâche */}
      <Dialog open={showTaskDetailDialog} onOpenChange={setShowTaskDetailDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{selectedTask?.title}</DialogTitle>
          </DialogHeader>
          {selectedTask && (
            <div className="space-y-4 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Statut</span>
                  <div className="flex items-center mt-1">
                    {getStatusIcon(selectedTask.status)}
                    <span className="ml-2">{getStatusText(selectedTask.status)}</span>
                  </div>
                </div>
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Priorité</span>
                  <div className="mt-1">
                    {getPriorityBadge(selectedTask.priority)}
                  </div>
                </div>
              </div>
              
              <div>
                <span className="text-sm font-medium text-muted-foreground">Description</span>
                <p className="mt-1">{selectedTask.description || "Aucune description"}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Date d'échéance</span>
                  <p className="mt-1">{selectedTask.dueDate || "Non définie"}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Projet</span>
                  <p className="mt-1">{selectedTask.project || "Non défini"}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Catégorie</span>
                  <p className="mt-1">{selectedTask.category || "Non catégorisée"}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Assignée à</span>
                  <p className="mt-1">{selectedTask.assignedTo || user?.fullName || "Vous"}</p>
                </div>
              </div>

              <div className="pt-4 border-t flex justify-between">
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      handleStatusChange(selectedTask.id, 
                        selectedTask.status === 'completed' ? 'pending' : 'completed');
                      setShowTaskDetailDialog(false);
                    }}
                  >
                    {selectedTask.status === 'completed' ? 'Marquer comme à faire' : 'Marquer comme terminée'}
                  </Button>
                  {canAssignTask && (
                    <>
                      <Input
                        placeholder="ID utilisateur (ex: 0360, SUP001)"
                        value={assignUserId}
                        onChange={(e) => setAssignUserId(e.target.value)}
                        className="w-56"
                      />
                      <Button
                        variant="secondary"
                        onClick={async () => {
                          try {
                            const updated = await taskService.assignTask(selectedTask.id, assignUserId.trim());
                            setTasks(prev => prev.map(t => t.id === updated.id ? { ...t, assignedTo: updated.assignedTo } as any : t));
                            toast({ title: 'Tâche assignée', description: `La tâche a été assignée à ${assignUserId}.` });
                            setAssignUserId("");
                            setShowTaskDetailDialog(false);
                          } catch (e) {
                            toast({ title: 'Erreur', description: 'Impossible d\'assigner la tâche.', variant: 'destructive' });
                          }
                        }}
                      >
                        Assigner
                      </Button>
                    </>
                  )}
                </div>
                <Button variant="default" onClick={() => setShowTaskDetailDialog(false)}>Fermer</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TasksPage;
