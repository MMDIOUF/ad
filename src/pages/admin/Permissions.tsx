import { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, Search, Shield, Users, FileText, Settings, Lock, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import adminDataService, { type PermissionGroup as GroupType, type PermissionRoles } from "@/services/adminDataService";

interface PermissionGroup extends GroupType {}

export default function Permissions() {
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [groups, setGroups] = useState<PermissionGroup[]>([]);
  const [hasChanges, setHasChanges] = useState(false);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [groupId]: !prev[groupId]
    }));
  };

  useEffect(() => {
    const data = adminDataService.getPermissionGroups() as PermissionGroup[];
    setGroups(data);
    // par défaut, ouvrir le premier groupe
    const initial: Record<string, boolean> = {};
    for (const g of data) initial[g.id] = g.id === data[0]?.id;
    setExpandedGroups(initial);
  }, []);

  const filteredGroups = groups.map(group => ({
    ...group,
    permissions: group.permissions.filter(permission =>
      permission.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      permission.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      permission.id.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })).filter(group => group.permissions.length > 0);

  const togglePermission = (permId: string, roleKey: keyof PermissionRoles) => {
    const updated = adminDataService.togglePermission(permId, roleKey) as PermissionGroup[];
    setGroups(updated);
    setHasChanges(true);
  };

  const getRoleBadge = (hasPermission: boolean, onClick?: () => void) => (
    <button onClick={onClick} className={`h-5 w-5 rounded-full flex items-center justify-center transition-colors ${
      hasPermission ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-200 hover:bg-gray-300'
    }`}>
      {hasPermission && <Check className="h-3 w-3 text-white" />}
    </button>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Gestion des permissions</h2>
        <p className="text-muted-foreground">
          Configurez les autorisations pour chaque rôle dans le système
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Rechercher des permissions..."
          className="w-full pl-8"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-background rounded-lg border">
        <div className="grid grid-cols-12 border-b bg-muted/50">
          <div className="col-span-5 p-4 font-medium">Permission</div>
          <div className="col-span-2 p-4 text-center font-medium">
            <div className="flex items-center justify-center space-x-2">
              <Shield className="h-4 w-4 text-blue-500" />
              <span>Admin</span>
            </div>
          </div>
          <div className="col-span-2 p-4 text-center font-medium">
            <div className="flex items-center justify-center space-x-2">
              <Users className="h-4 w-4 text-green-500" />
              <span>Superviseur</span>
            </div>
          </div>
          <div className="col-span-2 p-4 text-center font-medium">
            <div className="flex items-center justify-center space-x-2">
              <UserCheck className="h-4 w-4 text-purple-500" />
              <span>TA</span>
            </div>
          </div>
          <div className="col-span-1 p-4"></div>
        </div>

        <ScrollArea className="h-[calc(100vh-200px)] lg:h-[calc(100vh-160px)]">
          {filteredGroups.length > 0 ? (
            filteredGroups.map((group) => (
              <div key={group.id} className="border-b">
                <button
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors text-left"
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-1.5 rounded-md bg-muted">
                      {group.icon}
                    </div>
                    <div>
                      <h3 className="font-medium">{group.name}</h3>
                      <p className="text-sm text-muted-foreground">{group.description}</p>
                    </div>
                  </div>
                  {expandedGroups[group.id] ? (
                    <ChevronUp className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                  )}
                </button>

                {expandedGroups[group.id] && (
                  <div className="border-t">
                    {group.permissions.map((permission) => (
                      <div key={permission.id} className="grid grid-cols-12 border-t first:border-t-0">
                        <div className="col-span-5 p-4">
                          <div className="font-medium">{permission.name}</div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {permission.description}
                          </div>
                          <div className="mt-2">
                            <Badge variant="outline" className="text-xs font-mono">
                              {permission.id}
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="col-span-2 flex items-center justify-center p-4">
                          {getRoleBadge(permission.roles.admin, () => togglePermission(permission.id, 'admin'))}
                        </div>
                        
                        <div className="col-span-2 flex items-center justify-center p-4">
                          {getRoleBadge(permission.roles.supervisor, () => togglePermission(permission.id, 'supervisor'))}
                        </div>
                        
                        <div className="col-span-2 flex items-center justify-center p-4">
                          {getRoleBadge(permission.roles.ta, () => togglePermission(permission.id, 'ta'))}
                        </div>
                        
                        <div className="col-span-1 flex items-center justify-center p-4">
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <Lock className="h-4 w-4" />
                            <span className="sr-only">Gérer les exceptions</span>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              Aucune permission trouvée pour "{searchTerm}"
            </div>
          )}
        </ScrollArea>
      </div>

      <div className="flex justify-between items-center text-sm text-muted-foreground">
        <div>
          <Lock className="inline-block h-3.5 w-3.5 mr-1.5" />
          <span>Les paramètres marqués d'un cadenas nécessitent des privilèges administrateur</span>
        </div>
        <Button disabled={!hasChanges} onClick={() => { adminDataService.savePermissionGroups(groups); setHasChanges(false); }}>Enregistrer les modifications</Button>
      </div>
    </div>
  );
}
