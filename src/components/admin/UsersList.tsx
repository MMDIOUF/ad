import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { toast } from "@/components/ui/use-toast";
import mockUserService from "@/services/api/mockUserService";
import { Search, MoreVertical, UserPlus, Edit, Trash2, UserCheck, UserX } from "lucide-react";

// Interface pour les utilisateurs
interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
  status: string;
  lastLogin?: string;
  department?: string;
  position?: string;
  createdAt: string;
  updatedAt: string;
}

export default function UsersList() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  
  // États pour les modales
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  
  // État pour le formulaire de création/édition
  const [userForm, setUserForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "Téléopérateur",
    department: "Opérations",
    position: "Téléopérateur",
    password: ""
  });
  
  // Charger les utilisateurs
  useEffect(() => {
    loadUsers();
  }, []);
  
  // Appliquer les filtres
  useEffect(() => {
    applyFilters();
  }, [users, searchQuery, roleFilter, statusFilter]);
  
  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const allUsers = await mockUserService.getUsers();
      setUsers(allUsers);
      setFilteredUsers(allUsers);
    } catch (error) {
      console.error("Erreur lors du chargement des utilisateurs:", error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les utilisateurs.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Rafraîchissement temps-réel des utilisateurs (BroadcastChannel + storage)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key !== 'mock_users_v1') return;
      loadUsers();
    };
    window.addEventListener('storage', onStorage);

    let bc: BroadcastChannel | null = null;
    try {
      if ((window as any).BroadcastChannel) {
        bc = new BroadcastChannel('users_channel_v1');
        bc.onmessage = () => {
          loadUsers();
        };
      }
    } catch {}

    return () => {
      window.removeEventListener('storage', onStorage);
      try { bc && (bc.onmessage = null, bc.close()); } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  const applyFilters = () => {
    let result = [...users];
    
    // Filtre de recherche
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(user => 
        user.fullName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.id.toLowerCase().includes(query) ||
        (user.position && user.position.toLowerCase().includes(query))
      );
    }
    
    // Filtre de rôle
    if (roleFilter !== "all") {
      result = result.filter(user => user.role === roleFilter);
    }
    
    // Filtre de statut
    if (statusFilter !== "all") {
      result = result.filter(user => user.status === statusFilter);
    }
    
    setFilteredUsers(result);
  };
  
  // Créer un nouvel utilisateur
  const handleCreateUser = async () => {
    const { firstName, lastName, email, role, department, position } = userForm;
    
    if (!firstName || !lastName || !email || !role) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs obligatoires.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const fullName = `${firstName} ${lastName}`;
      const password = (userForm.password || 'user123').trim();
      const newUser = await mockUserService.createUser({
        fullName,
        email,
        role,
        department,
        position,
        password
      });
      
      // Mettre à jour la liste des utilisateurs
      setUsers(prev => [newUser, ...prev]);
      
      toast({
        title: "Utilisateur créé",
        description: `${fullName} a été créé avec succès.`,
      });
      
      // Réinitialiser le formulaire et fermer la boîte de dialogue
      resetForm();
      setShowCreateDialog(false);
    } catch (error) {
      console.error("Erreur lors de la création de l'utilisateur:", error);
      toast({
        title: "Erreur",
        description: "Impossible de créer l'utilisateur.",
        variant: "destructive",
      });
    }
  };
  
  // Mettre à jour un utilisateur
  const handleUpdateUser = async () => {
    if (!selectedUser) return;
    
    const { firstName, lastName, email, role, department, position } = userForm;
    
    if (!firstName || !lastName || !email || !role) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs obligatoires.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const fullName = `${firstName} ${lastName}`;
      const updatedUser = await mockUserService.updateUser(selectedUser.id, {
        fullName,
        email,
        role,
        department,
        position
      });
      
      // Mettre à jour la liste des utilisateurs
      setUsers(prev => 
        prev.map(user => user.id === updatedUser.id ? updatedUser : user)
      );
      
      toast({
        title: "Utilisateur mis à jour",
        description: `${fullName} a été mis à jour avec succès.`,
      });
      
      // Fermer la boîte de dialogue
      setShowEditDialog(false);
    } catch (error) {
      console.error("Erreur lors de la mise à jour de l'utilisateur:", error);
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour l'utilisateur.",
        variant: "destructive",
      });
    }
  };
  
  // Supprimer un utilisateur
  const handleDeleteUser = async () => {
    if (!selectedUser) return;
    
    try {
      await mockUserService.deleteUser(selectedUser.id);
      
      // Mettre à jour la liste des utilisateurs
      setUsers(prev => prev.filter(user => user.id !== selectedUser.id));
      
      toast({
        title: "Utilisateur supprimé",
        description: `${selectedUser.fullName} a été supprimé avec succès.`,
      });
      
      // Fermer la boîte de dialogue
      setShowDeleteDialog(false);
    } catch (error) {
      console.error("Erreur lors de la suppression de l'utilisateur:", error);
      toast({
        title: "Erreur",
        description: "Impossible de supprimer l'utilisateur.",
        variant: "destructive",
      });
    }
  };
  
  // Activer/désactiver un utilisateur
  const handleToggleUserStatus = async (user: User) => {
    const newStatus = user.status === "active" ? "inactive" : "active";
    
    try {
      const updatedUser = await mockUserService.updateUserStatus(user.id, newStatus as any);
      
      // Mettre à jour la liste des utilisateurs
      setUsers(prev => 
        prev.map(u => u.id === updatedUser.id ? updatedUser : u)
      );
      
      toast({
        title: `Utilisateur ${newStatus === "active" ? "activé" : "désactivé"}`,
        description: `Le compte de ${user.fullName} a été ${newStatus === "active" ? "activé" : "désactivé"}.`,
      });
    } catch (error) {
      console.error("Erreur lors de la mise à jour du statut:", error);
      toast({
        title: "Erreur",
        description: "Impossible de modifier le statut de l'utilisateur.",
        variant: "destructive",
      });
    }
  };
  
  // Changer le rôle d'un utilisateur
  const handleChangeUserRole = async (user: User, newRole: string) => {
    try {
      const updatedUser = await mockUserService.changeUserRole(user.id, newRole);
      
      // Mettre à jour la liste des utilisateurs
      setUsers(prev => 
        prev.map(u => u.id === updatedUser.id ? updatedUser : u)
      );
      
      toast({
        title: "Rôle modifié",
        description: `${user.fullName} est maintenant ${newRole}.`,
      });
    } catch (error) {
      console.error("Erreur lors du changement de rôle:", error);
      toast({
        title: "Erreur",
        description: "Impossible de modifier le rôle de l'utilisateur.",
        variant: "destructive",
      });
    }
  };
  
  // Ouvrir la boîte de dialogue d'édition
  const openEditDialog = (user: User) => {
    setSelectedUser(user);
    
    // Extraire prénom et nom
    const nameParts = user.fullName.split(" ");
    const firstName = nameParts[0] || "";
    const lastName = nameParts.slice(1).join(" ") || "";
    
    setUserForm({
      firstName,
      lastName,
      email: user.email,
      role: user.role,
      department: user.department || "Opérations",
      position: user.position || "",
      password: ""
    });
    
    setShowEditDialog(true);
  };
  
  // Ouvrir la boîte de dialogue de suppression
  const openDeleteDialog = (user: User) => {
    setSelectedUser(user);
    setShowDeleteDialog(true);
  };
  
  // Réinitialiser le formulaire
  const resetForm = () => {
    setUserForm({
      firstName: "",
      lastName: "",
      email: "",
      role: "Téléopérateur",
      department: "Opérations",
      position: "Téléopérateur",
      password: ""
    });
    setSelectedUser(null);
  };
  
  // Formater la date
  const formatDate = (dateString?: string) => {
    if (!dateString) return "Jamais";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return dateString;
    }
  };
  
  // Badge de statut
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-100 text-green-800">Actif</Badge>;
      case "inactive":
        return <Badge variant="secondary">Inactif</Badge>;
      default:
        return <Badge variant="outline">Inconnu</Badge>;
    }
  };
  
  // Badge de rôle
  const getRoleBadge = (role: string) => {
    switch (role) {
      case "Super Admin":
        return <Badge className="bg-red-100 text-red-800">Super Admin</Badge>;
      case "Admin":
        return <Badge className="bg-purple-100 text-purple-800">Admin</Badge>;
      case "Superviseur":
        return <Badge className="bg-primary/10 text-primary">Superviseur</Badge>;
      case "Quality Control":
        return <Badge className="bg-yellow-100 text-yellow-800">Quality Control</Badge>;
      case "Téléopérateur":
        return <Badge className="bg-green-100 text-green-800">Téléopérateur</Badge>;
      default:
        return <Badge>{role}</Badge>;
    }
  };
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Liste des utilisateurs</h2>
        <Button onClick={() => { resetForm(); setShowCreateDialog(true); }}>
          <UserPlus className="h-4 w-4 mr-2" />
          Nouvel utilisateur
        </Button>
      </div>
      
      {/* Filtres */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher un utilisateur..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="w-[200px]">
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Tous les rôles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les rôles</SelectItem>
              <SelectItem value="Super Admin">Super Admin</SelectItem>
              <SelectItem value="Admin">Admin</SelectItem>
              <SelectItem value="Superviseur">Superviseur</SelectItem>
              <SelectItem value="Quality Control">Quality Control</SelectItem>
              <SelectItem value="Téléopérateur">Téléopérateur</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-[180px]">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Tous les statuts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="active">Actif</SelectItem>
              <SelectItem value="inactive">Inactif</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      {/* Tableau des utilisateurs */}
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
            <UserPlus className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium">Aucun utilisateur trouvé</h3>
          <p className="text-muted-foreground mt-2">
            {searchQuery || roleFilter !== "all" || statusFilter !== "all"
              ? "Essayez de modifier vos critères de recherche."
              : "Commencez par ajouter un nouvel utilisateur."}
          </p>
          {!(searchQuery || roleFilter !== "all" || statusFilter !== "all") && (
            <Button 
              onClick={() => { resetForm(); setShowCreateDialog(true); }}
              className="mt-4"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Ajouter un utilisateur
            </Button>
          )}
        </div>
      ) : (
        <div className="border rounded-xl shadow-card card-lift">
          <Table className="table-enhanced">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">ID</TableHead>
                <TableHead className="w-[250px]">Nom complet</TableHead>
                <TableHead className="hidden md:table-cell w-[200px]">Email</TableHead>
                <TableHead className="w-[150px]">Rôle</TableHead>
                <TableHead className="hidden lg:table-cell w-[150px]">Département</TableHead>
                <TableHead className="w-[100px]">Statut</TableHead>
                <TableHead className="hidden lg:table-cell w-[150px]">Dernière connexion</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-mono">{user.id}</TableCell>
                  <TableCell className="font-medium">{user.fullName}</TableCell>
                  <TableCell className="hidden md:table-cell">{user.email}</TableCell>
                  <TableCell>{getRoleBadge(user.role)}</TableCell>
                  <TableCell className="hidden lg:table-cell">{user.department || "Non spécifié"}</TableCell>
                  <TableCell>{getStatusBadge(user.status)}</TableCell>
                  <TableCell className="hidden lg:table-cell">{formatDate(user.lastLogin)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Menu</span>
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem
                          onClick={() => openEditDialog(user)}
                          disabled={user.role === "Super Admin" && currentUser?.role !== "Super Admin"}
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Modifier
                        </DropdownMenuItem>
                        
                        <DropdownMenuSeparator />
                        
                        {/* Changement de statut */}
                        <DropdownMenuItem
                          onClick={() => handleToggleUserStatus(user)}
                          disabled={user.role === "Super Admin" && currentUser?.role !== "Super Admin"}
                        >
                          {user.status === "active" ? (
                            <>
                              <UserX className="h-4 w-4 mr-2" />
                              Désactiver
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-4 w-4 mr-2" />
                              Activer
                            </>
                          )}
                        </DropdownMenuItem>
                        
                        {/* Option pour changer le rôle (sauf pour les Super Admin) */}
                        {user.role !== "Super Admin" && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuLabel>Changer le rôle</DropdownMenuLabel>
                            {["Admin", "Superviseur", "Quality Control", "Téléopérateur"].map((role) => (
                              <DropdownMenuItem
                                key={role}
                                onClick={() => handleChangeUserRole(user, role)}
                                disabled={user.role === role}
                              >
                                {role}
                              </DropdownMenuItem>
                            ))}
                          </>
                        )}
                        
                        <DropdownMenuSeparator />
                        
                        {/* Suppression */}
                        <DropdownMenuItem
                          className="text-red-600"
                          onClick={() => openDeleteDialog(user)}
                          disabled={user.role === "Super Admin"}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      
      {/* Dialogue de création d'utilisateur */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Créer un nouvel utilisateur</DialogTitle>
            <DialogDescription>
              Remplissez les informations pour créer un compte utilisateur.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">Prénom*</Label>
                <Input
                  id="firstName"
                  value={userForm.firstName}
                  onChange={(e) => setUserForm({ ...userForm, firstName: e.target.value })}
                  placeholder="Prénom"
                  required
                />
              </div>
              <div>
                <Label htmlFor="lastName">Nom*</Label>
                <Input
                  id="lastName"
                  value={userForm.lastName}
                  onChange={(e) => setUserForm({ ...userForm, lastName: e.target.value })}
                  placeholder="Nom"
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="email">Adresse email*</Label>
              <Input
                id="email"
                type="email"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                placeholder="prenom.nom@ipsos.com"
                required
              />
            </div>
            <div>
              <Label htmlFor="role">Rôle*</Label>
              <Select
                value={userForm.role}
                onValueChange={(value) => setUserForm({ ...userForm, role: value })}
              >
                <SelectTrigger id="role">
                  <SelectValue placeholder="Sélectionner un rôle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="Superviseur">Superviseur</SelectItem>
                  <SelectItem value="Quality Control">Quality Control</SelectItem>
                  <SelectItem value="Téléopérateur">Téléopérateur</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="department">Département</Label>
                <Select
                  value={userForm.department}
                  onValueChange={(value) => setUserForm({ ...userForm, department: value })}
                >
                  <SelectTrigger id="department">
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Direction">Direction</SelectItem>
                    <SelectItem value="Opérations">Opérations</SelectItem>
                    <SelectItem value="Qualité">Qualité</SelectItem>
                    <SelectItem value="IT">IT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="position">Poste</Label>
                <Input
                  id="position"
                  value={userForm.position}
                  onChange={(e) => setUserForm({ ...userForm, position: e.target.value })}
                  placeholder="Poste occupé"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="password">Mot de passe temporaire</Label>
              <Input
                id="password"
                type="text"
                value={userForm.password || "user123"}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                placeholder="Mot de passe temporaire"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Laissez vide pour utiliser le mot de passe par défaut (user123).
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleCreateUser}>
              Créer l'utilisateur
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Dialogue d'édition d'utilisateur */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Modifier l'utilisateur</DialogTitle>
            <DialogDescription>
              Modifiez les informations de {selectedUser?.fullName}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-firstName">Prénom*</Label>
                <Input
                  id="edit-firstName"
                  value={userForm.firstName}
                  onChange={(e) => setUserForm({ ...userForm, firstName: e.target.value })}
                  placeholder="Prénom"
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-lastName">Nom*</Label>
                <Input
                  id="edit-lastName"
                  value={userForm.lastName}
                  onChange={(e) => setUserForm({ ...userForm, lastName: e.target.value })}
                  placeholder="Nom"
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="edit-email">Adresse email*</Label>
              <Input
                id="edit-email"
                type="email"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                placeholder="prenom.nom@ipsos.com"
                required
              />
            </div>
            <div>
              <Label htmlFor="edit-role">Rôle*</Label>
              <Select
                value={userForm.role}
                onValueChange={(value) => setUserForm({ ...userForm, role: value })}
                disabled={selectedUser?.role === "Super Admin"}
              >
                <SelectTrigger id="edit-role">
                  <SelectValue placeholder="Sélectionner un rôle" />
                </SelectTrigger>
                <SelectContent>
                  {selectedUser?.role === "Super Admin" && (
                    <SelectItem value="Super Admin">Super Admin</SelectItem>
                  )}
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="Superviseur">Superviseur</SelectItem>
                  <SelectItem value="Quality Control">Quality Control</SelectItem>
                  <SelectItem value="Téléopérateur">Téléopérateur</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-department">Département</Label>
                <Select
                  value={userForm.department}
                  onValueChange={(value) => setUserForm({ ...userForm, department: value })}
                >
                  <SelectTrigger id="edit-department">
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Direction">Direction</SelectItem>
                    <SelectItem value="Opérations">Opérations</SelectItem>
                    <SelectItem value="Qualité">Qualité</SelectItem>
                    <SelectItem value="IT">IT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="edit-position">Poste</Label>
                <Input
                  id="edit-position"
                  value={userForm.position}
                  onChange={(e) => setUserForm({ ...userForm, position: e.target.value })}
                  placeholder="Poste occupé"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleUpdateUser}>
              Mettre à jour
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Dialogue de confirmation de suppression */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmer la suppression</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer {selectedUser?.fullName} ?
              Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              L'utilisateur sera définitivement supprimé du système et perdra tous ses accès.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Annuler
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteUser}
            >
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
