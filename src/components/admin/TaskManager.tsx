import React, { useState, useEffect } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Search, Plus, Edit, Trash2, Check, X, Calendar, Clock } from "lucide-react";

// Importer les services simulés
import mockTaskService from "@/services/api/mockTaskService";
import mockUserService from "@/services/api/mockUserService";
import { Task, CreateTaskData, UpdateTaskData } from "@/services/api/taskService";
import type { User } from "@/services/api/userService";

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-primary/10 text-primary",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-orange-100 text-orange-800",
  urgent: "bg-red-100 text-red-800"
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-gray-100 text-gray-800",
  in_progress: "bg-primary/10 text-primary",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800"
};

const TaskManager: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showCreateDialog, setShowCreateDialog] = useState<boolean>(false);
  const [showEditDialog, setShowEditDialog] = useState<boolean>(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState<boolean>(false);
  const [currentTask, setCurrentTask] = useState<Task | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  
  // État pour les formulaires
  const [taskForm, setTaskForm] = useState<CreateTaskData>({
    title: "",
    description: "",
    priority: "medium",
    dueDate: "",
    assignedTo: "",
  });
  
  // Charger les tâches et les utilisateurs au chargement du composant
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        const tasksResult = await mockTaskService.getTasks();
        setTasks(tasksResult.tasks);
        
        const usersResult = await mockUserService.getUsers();
        setUsers(usersResult);
      } catch (error) {
        console.error("Erreur lors du chargement des données:", error);
        toast({
          title: "Erreur",
          description: "Impossible de charger les données des tâches.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    loadData();
  }, []);
  
  // Filtrer les tâches en fonction de la recherche
  const filteredTasks = tasks.filter(task =>
    task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    task.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    task.assignedTo?.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  // Ouvrir le dialogue de création de tâche
  const handleOpenCreateDialog = () => {
    setTaskForm({
      title: "",
      description: "",
      priority: "medium",
      dueDate: "",
      assignedTo: "",
    });
    setShowCreateDialog(true);
  };
  
  // Ouvrir le dialogue d'édition de tâche
  const handleOpenEditDialog = (task: Task) => {
    setCurrentTask(task);
    setTaskForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate: task.dueDate || "",
      assignedTo: task.assignedTo || "",
    });
    setShowEditDialog(true);
  };
  
  // Ouvrir le dialogue de suppression de tâche
  const handleOpenDeleteDialog = (task: Task) => {
    setCurrentTask(task);
    setShowDeleteDialog(true);
  };
  
  // Créer une nouvelle tâche
  const handleCreateTask = async () => {
    try {
      if (!taskForm.title.trim()) {
        toast({
          title: "Erreur",
          description: "Le titre de la tâche est requis.",
          variant: "destructive"
        });
        return;
      }
      
      const newTask = await mockTaskService.createTask(taskForm);
      setTasks([newTask, ...tasks]);
      setShowCreateDialog(false);
      
      toast({
        title: "Tâche créée",
        description: "La tâche a été créée avec succès."
      });
    } catch (error) {
      console.error("Erreur lors de la création de la tâche:", error);
      toast({
        title: "Erreur",
        description: "Impossible de créer la tâche.",
        variant: "destructive"
      });
    }
  };
  
  // Mettre à jour une tâche
  const handleUpdateTask = async () => {
    if (!currentTask) return;
    
    try {
      if (!taskForm.title.trim()) {
        toast({
          title: "Erreur",
          description: "Le titre de la tâche est requis.",
          variant: "destructive"
        });
        return;
      }
      
      // Préparer les données de mise à jour en combinant le formulaire et le statut
      const updateData: UpdateTaskData = {
        ...taskForm,
        status: currentTask.status // Ajouter le statut mis à jour
      };
      
      const updatedTask = await mockTaskService.updateTask(currentTask.id, updateData);
      
      setTasks(tasks.map(task => 
        task.id === updatedTask.id ? updatedTask : task
      ));
      
      setShowEditDialog(false);
      
      toast({
        title: "Tâche mise à jour",
        description: "La tâche a été mise à jour avec succès."
      });
    } catch (error) {
      console.error("Erreur lors de la mise à jour de la tâche:", error);
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour la tâche.",
        variant: "destructive"
      });
    }
  };
  
  // Supprimer une tâche
  const handleDeleteTask = async () => {
    if (!currentTask) return;
    
    try {
      await mockTaskService.deleteTask(currentTask.id);
      
      setTasks(tasks.filter(task => task.id !== currentTask.id));
      setShowDeleteDialog(false);
      
      toast({
        title: "Tâche supprimée",
        description: "La tâche a été supprimée avec succès."
      });
    } catch (error) {
      console.error("Erreur lors de la suppression de la tâche:", error);
      toast({
        title: "Erreur",
        description: "Impossible de supprimer la tâche.",
        variant: "destructive"
      });
    }
  };
  
  // Formater la date
  const formatDate = (dateString?: string) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR').format(date);
  };
  
  // Trouver le nom de l'utilisateur à partir de son ID
  const getUserNameById = (userId?: string) => {
    if (!userId) return "-";
    const user = users.find(u => u.id === userId);
    return user ? user.fullName : userId;
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Gestion des Tâches</CardTitle>
        <CardDescription>
          Créez, assignez et gérez des tâches pour votre équipe
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between space-x-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Rechercher une tâche..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
          <Button onClick={handleOpenCreateDialog}>
            <Plus className="h-4 w-4 mr-1" /> Nouvelle tâche
          </Button>
        </div>
        
        {isLoading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="text-center p-8 border border-dashed rounded-md">
            <p className="text-muted-foreground">
              {searchQuery ? "Aucune tâche ne correspond à votre recherche." : "Aucune tâche n'a été créée pour le moment."}
            </p>
          </div>
        ) : (
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Titre</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Priorité</TableHead>
                  <TableHead>Assigné à</TableHead>
                  <TableHead>Échéance</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell className="font-medium">{task.title}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_COLORS[task.status] || ""}>
                        {task.status === "pending" ? "À faire" : 
                         task.status === "in_progress" ? "En cours" : 
                         task.status === "completed" ? "Terminé" : 
                         "Annulé"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={PRIORITY_COLORS[task.priority] || ""}>
                        {task.priority === "low" ? "Basse" : 
                         task.priority === "medium" ? "Moyenne" : 
                         task.priority === "high" ? "Élevée" : 
                         "Urgente"}
                      </Badge>
                    </TableCell>
                    <TableCell>{getUserNameById(task.assignedTo)}</TableCell>
                    <TableCell>{formatDate(task.dueDate)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleOpenEditDialog(task)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleOpenDeleteDialog(task)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      
      {/* Dialogue de création de tâche */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer une nouvelle tâche</DialogTitle>
            <DialogDescription>
              Remplissez les informations pour créer une nouvelle tâche.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Titre*</Label>
              <Input 
                id="title" 
                value={taskForm.title}
                onChange={(e) => setTaskForm({...taskForm, title: e.target.value})}
                placeholder="Titre de la tâche"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea 
                id="description" 
                value={taskForm.description}
                onChange={(e) => setTaskForm({...taskForm, description: e.target.value})}
                placeholder="Description détaillée de la tâche"
                rows={3}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="priority">Priorité</Label>
                <Select 
                  value={taskForm.priority} 
                  onValueChange={(value) => setTaskForm({...taskForm, priority: value as any})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner la priorité" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Basse</SelectItem>
                    <SelectItem value="medium">Moyenne</SelectItem>
                    <SelectItem value="high">Élevée</SelectItem>
                    <SelectItem value="urgent">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="dueDate">Date d'échéance</Label>
                <Input 
                  id="dueDate" 
                  type="date" 
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({...taskForm, dueDate: e.target.value})}
                />
              </div>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="assignedTo">Assigner à</Label>
              <Select 
                value={taskForm.assignedTo || 'none'} 
                onValueChange={(value) => setTaskForm({...taskForm, assignedTo: value === 'none' ? '' : value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un utilisateur" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Non assigné</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.fullName} ({user.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleCreateTask}>
              Créer la tâche
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Dialogue d'édition de tâche */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier la tâche</DialogTitle>
            <DialogDescription>
              Mettez à jour les informations de la tâche.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-title">Titre*</Label>
              <Input 
                id="edit-title" 
                value={taskForm.title}
                onChange={(e) => setTaskForm({...taskForm, title: e.target.value})}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea 
                id="edit-description" 
                value={taskForm.description}
                onChange={(e) => setTaskForm({...taskForm, description: e.target.value})}
                rows={3}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-priority">Priorité</Label>
                <Select 
                  value={taskForm.priority} 
                  onValueChange={(value) => setTaskForm({...taskForm, priority: value as any})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner la priorité" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Basse</SelectItem>
                    <SelectItem value="medium">Moyenne</SelectItem>
                    <SelectItem value="high">Élevée</SelectItem>
                    <SelectItem value="urgent">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="edit-dueDate">Date d'échéance</Label>
                <Input 
                  id="edit-dueDate" 
                  type="date" 
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({...taskForm, dueDate: e.target.value})}
                />
              </div>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-assignedTo">Assigner à</Label>
              <Select 
                value={taskForm.assignedTo || 'none'} 
                onValueChange={(value) => setTaskForm({...taskForm, assignedTo: value === 'none' ? '' : value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un utilisateur" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Non assigné</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.fullName} ({user.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {currentTask && (
              <div className="grid gap-2">
                <Label htmlFor="edit-status">Statut</Label>
                <Select 
                  value={currentTask.status} 
                  onValueChange={(value) => {
                    if (currentTask) {
                      setCurrentTask({...currentTask, status: value as any});
                      // Ne pas ajouter le status au taskForm car ce n'est pas dans son type
                      // On mettra à jour le statut séparément lors de la soumission
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner le statut" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">À faire</SelectItem>
                    <SelectItem value="in_progress">En cours</SelectItem>
                    <SelectItem value="completed">Terminé</SelectItem>
                    <SelectItem value="cancelled">Annulé</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleUpdateTask}>
              Mettre à jour
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Dialogue de confirmation de suppression */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Êtes-vous sûr de vouloir supprimer cette tâche?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action ne peut pas être annulée. La tâche sera définitivement supprimée.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction 
              className="bg-red-600 hover:bg-red-700"
              onClick={handleDeleteTask}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};

export default TaskManager;
