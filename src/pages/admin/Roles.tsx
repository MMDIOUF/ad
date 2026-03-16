import { useEffect, useState } from "react";
import { Search, Plus, MoreVertical, Edit, Trash2, Users, Shield, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import adminDataService, { type Role as RoleType } from "@/services/adminDataService";
import mockUserService from "@/services/api/mockUserService";
import { useNavigate } from "react-router-dom";

interface Role extends RoleType {}

export default function Roles() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const baseRoles = adminDataService.getRoles() as Role[];
      try {
        const users = await mockUserService.getUsers();
        if (!mounted) return;
        const map: Record<string, string[]> = {
          'Administrateur': ['Super Admin','Admin'],
          'Superviseur': ['Superviseur'],
          'TA': ['Téléopérateur'],
          'Consultant': ['Quality Control'],
        };
        const next = baseRoles.map(r => {
          const roleNames = map[r.name] || [r.name];
          const count = users.filter(u => roleNames.includes(u.role as any)).length;
          return { ...r, usersCount: count } as Role;
        });
        setRoles(next);
      } catch {
        // en cas d'échec, afficher les valeurs existantes
        if (mounted) setRoles(baseRoles);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const filteredRoles = (roles || []).filter(role => 
    role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    role.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDeleteClick = (role: Role) => {
    setSelectedRole(role);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (selectedRole && !selectedRole.isSystem) {
      adminDataService.deleteRole(selectedRole.id);
      // Recalculer les compteurs dynamiquement
      try {
        const baseRoles = adminDataService.getRoles() as Role[];
        const users = await mockUserService.getUsers();
        const map: Record<string, string[]> = {
          'Administrateur': ['Super Admin','Admin'],
          'Superviseur': ['Superviseur'],
          'TA': ['Téléopérateur'],
          'Consultant': ['Quality Control'],
        };
        const next = (baseRoles || []).map(r => {
          const roleNames = map[r.name] || [r.name];
          const count = (users || []).filter(u => (roleNames || []).includes(u.role as any)).length;
          return { ...r, usersCount: count } as Role;
        });
        setRoles(next);
      } catch {
        setRoles(adminDataService.getRoles() as Role[]);
      }
    }
    setIsDeleteDialogOpen(false);
    setSelectedRole(null);
  };

  const handleCreate = async () => {
    const name = window.prompt('Nom du rôle');
    if (!name) return;
    const description = window.prompt('Description du rôle') || '';
    adminDataService.addRole({ name, description, permissions: [], usersCount: 0, isSystem: false } as any);
    // Recalculer les compteurs dynamiquement
    try {
      const baseRoles = adminDataService.getRoles() as Role[];
      const users = await mockUserService.getUsers();
      const map: Record<string, string[]> = {
        'Administrateur': ['Super Admin','Admin'],
        'Superviseur': ['Superviseur'],
        'TA': ['Téléopérateur'],
        'Consultant': ['Quality Control'],
      };
      const next = (baseRoles || []).map(r => {
        const roleNames = map[r.name] || [r.name];
        const count = (users || []).filter(u => (roleNames || []).includes(u.role as any)).length;
        return { ...r, usersCount: count } as Role;
      });
      setRoles(next);
    } catch {
      setRoles(adminDataService.getRoles() as Role[]);
    }
  };

  const getPermissionBadges = (permissions: string[]) => {
    const permissionLabels: Record<string, string> = {
      "users:manage": "Gestion Utilisateurs",
      "roles:manage": "Gestion Rôles",
      "settings:manage": "Gestion Paramètres",
      "reports:view": "Voir Rapports",
      "tasks:manage": "Gestion Tâches",
      "tasks:view": "Voir Tâches",
      "tasks:edit": "Modifier Tâches"
    };

    return (permissions || []).map(permission => (
      <Badge key={permission} variant="outline" className="mr-1 mb-1">
        {permissionLabels[permission] || permission}
      </Badge>
    ));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Gestion des rôles</h2>
          <p className="text-muted-foreground">
            Créez et gérez les rôles et les autorisations des utilisateurs
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Nouveau rôle
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Rechercher des rôles..."
            className="w-full pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(filteredRoles || []).map((role) => (
          <div key={role.id} className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    {role.name === "Administrateur" ? (
                      <Shield className="h-5 w-5 text-primary" />
                    ) : role.name === "Superviseur" ? (
                      <UserCheck className="h-5 w-5 text-primary" />
                    ) : (
                      <Users className="h-5 w-5 text-primary" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold">{role.name}</h3>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Users className="mr-1 h-3.5 w-3.5" />
                      <span>{role.usersCount} utilisateur{role.usersCount > 1 ? 's' : ''}</span>
                    </div>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreVertical className="h-4 w-4" />
                      <span className="sr-only">Actions</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <Edit className="mr-2 h-4 w-4" />
                      <span>Modifier</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      className="text-red-600"
                      onClick={() => handleDeleteClick(role)}
                      disabled={role.isSystem}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      <span>Supprimer</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              
              <p className="mt-4 text-sm text-muted-foreground">
                {role.description}
              </p>
              
              <div className="mt-4 pt-4 border-t">
                <h4 className="text-sm font-medium mb-2">Permissions</h4>
                <div className="flex flex-wrap">
                  {getPermissionBadges(role.permissions)}
                </div>
              </div>
              
              {role.isSystem && (
                <div className="mt-4 pt-4 border-t">
                  <Badge variant="secondary">Rôle système</Badge>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ce rôle est intégré au système et ne peut pas être supprimé
                  </p>
                </div>
              )}
            </div>
            
            <div className="bg-muted/50 px-6 py-3 rounded-b-lg border-t">
              <Button variant="outline" size="sm" className="w-full" onClick={() => navigate(`/admin/user-management?role=${encodeURIComponent(role.name)}`)}>
                Gérer les utilisateurs
              </Button>
            </div>
          </div>
        ))}
        
        {filteredRoles.length === 0 && (
          <div className="col-span-full py-12 text-center">
            <p className="text-muted-foreground">Aucun rôle trouvé</p>
          </div>
        )}
      </div>

      {/* Dialogue de confirmation de suppression */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer le rôle</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer le rôle "{selectedRole?.name}" ? Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-muted/50 p-4 rounded-md">
            <p className="text-sm">
              <span className="font-medium">{selectedRole?.usersCount} utilisateur(s)</span> seront affectés par cette suppression.
              Vous devrez leur attribuer un nouveau rôle.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Annuler
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Supprimer définitivement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
