import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Users, UserCheck } from "lucide-react";
import UserRoleManager from "@/components/admin/UserRoleManager";

const AdminPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("users");

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Administration</h1>
          <p className="text-muted-foreground">Gérez les utilisateurs, les rôles et les paramètres du système</p>
        </div>
        <Shield className="h-8 w-8 text-primary" />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-3 w-full">
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span>Utilisateurs</span>
          </TabsTrigger>
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <UserCheck className="h-4 w-4" />
            <span>Rôles</span>
          </TabsTrigger>
          <TabsTrigger value="permissions" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            <span>Permissions</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Gestion des utilisateurs</CardTitle>
              <CardDescription>Gérez les comptes utilisateurs, activez ou désactivez des accès</CardDescription>
            </CardHeader>
            <CardContent>
              <UserRoleManager />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roles" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Gestion des rôles</CardTitle>
              <CardDescription>Configurez les rôles et leurs autorisations associées</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-4 gap-4">
                  {['Super Admin', 'Admin', 'Superviseur', 'Téléopérateur', 'Quality Control'].map((role) => (
                    <Card key={role}>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">{role}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">
                          {role === 'Super Admin' ? 'Accès complet à toutes les fonctionnalités et données' : 
                           role === 'Admin' ? 'Gestion des utilisateurs et de la plupart des paramètres système' : 
                           role === 'Superviseur' ? 'Gestion des équipes et projets assignés' : 
                           role === 'Téléopérateur' ? 'Accès aux tâches et enquêtes assignées' : 
                           'Validation et contrôle qualité des données'}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="permissions" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Gestion des permissions</CardTitle>
              <CardDescription>Définissez des permissions détaillées par rôle et fonction</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="relative overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-muted/40">
                    <tr>
                      <th scope="col" className="px-4 py-3">Permission</th>
                      <th scope="col" className="px-4 py-3 text-center">Super Admin</th>
                      <th scope="col" className="px-4 py-3 text-center">Admin</th>
                      <th scope="col" className="px-4 py-3 text-center">Superviseur</th>
                      <th scope="col" className="px-4 py-3 text-center">Téléopérateur</th>
                      <th scope="col" className="px-4 py-3 text-center">Quality Control</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      {perm: "Créer des utilisateurs", roles: ["Super Admin", "Admin"]},
                      {perm: "Modifier les rôles", roles: ["Super Admin"]},
                      {perm: "Supprimer des utilisateurs", roles: ["Super Admin"]},
                      {perm: "Gérer les tâches", roles: ["Super Admin", "Admin", "Superviseur"]},
                      {perm: "Assigner des tâches", roles: ["Super Admin", "Admin", "Superviseur"]},
                      {perm: "Voir tous les rapports", roles: ["Super Admin", "Admin"]},
                      {perm: "Créer des rapports", roles: ["Super Admin", "Admin", "Superviseur", "Quality Control"]},
                      {perm: "Gérer les paramètres système", roles: ["Super Admin"]},
                      {perm: "Envoyer des messages globaux", roles: ["Super Admin", "Admin"]},
                    ].map((item, index) => (
                      <tr key={index} className="border-b hover:bg-muted/50">
                        <td className="px-4 py-3 font-medium">{item.perm}</td>
                        {["Super Admin", "Admin", "Superviseur", "Téléopérateur", "Quality Control"].map((role) => (
                          <td key={role} className="px-4 py-3 text-center">
                            {item.roles.includes(role) ? 
                              <span className="text-green-600">✓</span> : 
                              <span className="text-red-600">✗</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
};

export default AdminPage;
