import React, { useState, useEffect } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/use-toast";
import { Search, Check, X, AlertCircle } from "lucide-react";

// Dans un environnement réel, ces services seraient connectés à une API
// Pour la démonstration, nous utilisons les services simulés
import mockUserService from "@/services/api/mockUserService";

interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
  status: 'active' | 'inactive' | 'pending';
  lastLogin?: string;
}

const AVAILABLE_ROLES = [
  { value: "Admin", label: "Administrateur" },
  { value: "Superviseur", label: "Superviseur" },
  { value: "TA", label: "TA (Technicien Assistant)" },
  { value: "Chef de projet", label: "Chef de projet" },
  { value: "MSU", label: "MSU" },
  { value: "Field", label: "Field" },
  { value: "DP/Scripting", label: "DP/Scripting" }
];

const UserRoleManager: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [isChangeRoleDialogOpen, setIsChangeRoleDialogOpen] = useState<boolean>(false);

  // Charger la liste des utilisateurs au chargement du composant
  useEffect(() => {
    const loadUsers = async () => {
      try {
        setIsLoading(true);
        const allUsers = await mockUserService.getUsers();
        
        // Filtrer les Super Admins qui ne peuvent pas être modifiés
        const editableUsers = allUsers.filter(user => user.role !== "Super Admin");
        
        setUsers(editableUsers);
        setFilteredUsers(editableUsers);
      } catch (error) {
        console.error("Erreur lors du chargement des utilisateurs:", error);
        toast({
          title: "Erreur",
          description: "Impossible de charger la liste des utilisateurs.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    loadUsers();
  }, []);

  // Rafraîchissement temps-réel des utilisateurs (BroadcastChannel + storage)
  useEffect(() => {
    const reload = async () => {
      try {
        const allUsers = await mockUserService.getUsers();
        const editableUsers = allUsers.filter(user => user.role !== "Super Admin");
        setUsers(editableUsers);
        setFilteredUsers(editableUsers);
      } catch {}
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key !== 'mock_users_v1') return;
      reload();
    };
    window.addEventListener('storage', onStorage);

    let bc: BroadcastChannel | null = null;
    try {
      if ((window as any).BroadcastChannel) {
        bc = new BroadcastChannel('users_channel_v1');
        bc.onmessage = () => reload();
      }
    } catch {}

    return () => {
      window.removeEventListener('storage', onStorage);
      try { bc && (bc.onmessage = null, bc.close()); } catch {}
    };
  }, []);

  // Filtrer les utilisateurs en fonction de la recherche
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredUsers(users);
      return;
    }
    
    const lowerCaseQuery = searchQuery.toLowerCase();
    const filtered = users.filter(user => 
      user.fullName.toLowerCase().includes(lowerCaseQuery) ||
      user.email.toLowerCase().includes(lowerCaseQuery) ||
      user.id.toLowerCase().includes(lowerCaseQuery) ||
      user.role.toLowerCase().includes(lowerCaseQuery)
    );
    
    setFilteredUsers(filtered);
  }, [searchQuery, users]);

  // Ouvrir la boîte de dialogue pour changer le rôle
  const handleOpenChangeRoleDialog = (user: User) => {
    setSelectedUser(user);
    setSelectedRole(user.role);
    setIsChangeRoleDialogOpen(true);
  };

  // Fermer la boîte de dialogue
  const handleCloseChangeRoleDialog = () => {
    setSelectedUser(null);
    setSelectedRole("");
    setIsChangeRoleDialogOpen(false);
  };

  // Changer le rôle d'un utilisateur
  const handleChangeRole = async () => {
    if (!selectedUser || !selectedRole) return;
    
    try {
      await mockUserService.changeUserRole(selectedUser.id, selectedRole);
      
      // Mettre à jour la liste des utilisateurs
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === selectedUser.id 
            ? { ...user, role: selectedRole } 
            : user
        )
      );
      
      toast({
        title: "Rôle modifié",
        description: `Le rôle de ${selectedUser.fullName} a été changé en ${selectedRole}.`,
      });
      
      handleCloseChangeRoleDialog();
    } catch (error) {
      console.error("Erreur lors du changement de rôle:", error);
      toast({
        title: "Erreur",
        description: "Impossible de changer le rôle de l'utilisateur.",
        variant: "destructive"
      });
    }
  };

  // Afficher un indicateur de statut
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="outline" className="bg-green-100 text-green-800">Actif</Badge>;
      case "inactive":
        return <Badge variant="outline" className="bg-gray-100 text-gray-800">Inactif</Badge>;
      case "pending":
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">En attente</Badge>;
      default:
        return <Badge variant="outline">Inconnu</Badge>;
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Gestion des Rôles Utilisateur</CardTitle>
        <CardDescription>
          Gérez les rôles des utilisateurs pour contrôler leur accès au système. 
          Les Super Administrateurs ne peuvent pas être modifiés.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center space-x-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Rechercher un utilisateur..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
          <Button
            onClick={() => setSearchQuery("")}
            variant="outline"
            className="shrink-0"
          >
            Réinitialiser
          </Button>
        </div>

        {isLoading ? (
          <div className="py-8 text-center">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Chargement des utilisateurs...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-8 text-center">
            <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">Aucun utilisateur trouvé</p>
          </div>
        ) : (
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom complet</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>ID</TableHead>
                  <TableHead>Rôle actuel</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.fullName}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.id}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{user.role}</Badge>
                    </TableCell>
                    <TableCell>{renderStatusBadge(user.status)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenChangeRoleDialog(user)}
                        disabled={user.role === "Super Admin"}
                      >
                        Changer le rôle
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <AlertDialog open={isChangeRoleDialogOpen} onOpenChange={setIsChangeRoleDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Modifier le rôle utilisateur</AlertDialogTitle>
              <AlertDialogDescription>
                {selectedUser && (
                  <>
                    Vous êtes sur le point de modifier le rôle de <strong>{selectedUser.fullName}</strong>.
                    Cela affectera ses permissions et son accès au système.
                  </>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="py-4">
              <label className="block text-sm font-medium mb-2">
                Sélectionnez un nouveau rôle :
              </label>
              <Select
                value={selectedRole}
                onValueChange={setSelectedRole}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Sélectionner un rôle" />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABLE_ROLES.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel onClick={handleCloseChangeRoleDialog}>
                Annuler
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleChangeRole}
                className="bg-primary"
              >
                Confirmer
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
};

export default UserRoleManager;
