import { useState } from "react";
import { Search, Plus, MoreVertical, Pencil, Trash2, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'inactive' | 'pending';
  lastActive: string;
}

export default function Users() {
  const [searchTerm, setSearchTerm] = useState("");
  
  const users: User[] = [
    {
      id: "1",
      name: "Jean Dupont",
      email: "jean.dupont@example.com",
      role: "Admin",
      status: "active",
      lastActive: "2023-10-01T14:30:00"
    },
    {
      id: "2",
      name: "Marie Martin",
      email: "marie.martin@example.com",
      role: "Superviseur",
      status: "active",
      lastActive: "2023-10-02T09:15:00"
    },
    {
      id: "3",
      name: "Pierre Dubois",
      email: "pierre.dubois@example.com",
      role: "TA",
      status: "inactive",
      lastActive: "2023-09-28T16:45:00"
    },
    {
      id: "4",
      name: "Sophie Lambert",
      email: "sophie.lambert@example.com",
      role: "TA",
      status: "pending",
      lastActive: "2023-10-01T11:20:00"
    }
  ];

  const filteredUsers = (users || []).filter(user => 
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: User['status']) => {
    switch (status) {
      case 'active':
        return <Badge variant="outline" className="border-green-200 text-green-800 bg-green-50">Actif</Badge>;
      case 'inactive':
        return <Badge variant="outline" className="border-gray-200 text-gray-600 bg-gray-50">Inactif</Badge>;
      case 'pending':
        return <Badge variant="outline" className="border-yellow-200 text-yellow-800 bg-yellow-50">En attente</Badge>;
      default:
        return <Badge variant="outline">Inconnu</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Gestion des utilisateurs</h2>
          <p className="text-muted-foreground">
            Gérez les comptes et les autorisations des utilisateurs
          </p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter un utilisateur
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Rechercher des utilisateurs..."
            className="w-full pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="outline">
          <Filter className="mr-2 h-4 w-4" />
          Filtres
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
        <Table className="min-w-full divide-y divide-gray-200">
          <TableHeader>
              <TableRow>
                <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</TableHead>
                <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nom</TableHead>
                <TableHead className="hidden sm:table-cell px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</TableHead>
                <TableHead className="hidden md:table-cell px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rôle</TableHead>
                <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</TableHead>
                <TableHead className="hidden md:table-cell px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dernière connexion</TableHead>
                <TableHead className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</TableHead>
              </TableRow>
          </TableHeader>
          <TableBody>
              {(filteredUsers || []).length > 0 ? (
                (filteredUsers || []).map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="px-4 py-3 font-mono">{user.id}</TableCell>
                    <TableCell className="px-4 py-3 font-medium">{user.name}</TableCell>
                    <TableCell className="hidden sm:table-cell px-4 py-3">{user.email}</TableCell>
                    <TableCell className="hidden md:table-cell px-4 py-3">
                      <Badge variant="secondary">{user.role}</Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3">{getStatusBadge(user.status)}</TableCell>
                    <TableCell className="hidden md:table-cell px-4 py-3">{formatDate(user.lastActive)}</TableCell>
                    <TableCell className="px-4 py-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Ouvrir le menu</span>
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>
                          <Pencil className="mr-2 h-4 w-4" />
                          <span>Modifier</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600">
                          <Trash2 className="mr-2 h-4 w-4" />
                          <span>Supprimer</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    Aucun utilisateur trouvé.
                  </TableCell>
                </TableRow>
              )}
          </TableBody>
        </Table>
        </div>
      </div>

      <div className="flex items-center justify-between px-2 text-sm text-muted-foreground">
        <div>Affichage de <span className="font-medium">1</span> à <span className="font-medium">{filteredUsers.length}</span> sur <span className="font-medium">{filteredUsers.length}</span> utilisateurs</div>
        <div className="flex space-x-2">
          <Button variant="outline" size="sm" disabled>
            Précédent
          </Button>
          <Button variant="outline" size="sm" disabled>
            Suivant
          </Button>
        </div>
      </div>
    </div>
  );
}
