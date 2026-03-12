import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import UserCreationManager from "@/components/admin/UserCreationManager";
import UsersList from "@/components/admin/UsersList";
import UserAccessManager from "@/components/admin/UserAccessManager";

// Page de gestion des utilisateurs pour les administrateurs
export default function AdminUsersPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("users"); // Changer l'onglet par défaut pour "users"

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">Gestion des utilisateurs</h1>
          <p className="text-muted-foreground">
            Gérez les utilisateurs, approuvez les demandes de création et configurez les accès
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-8">
          <TabsTrigger value="users">Utilisateurs</TabsTrigger>
          <TabsTrigger value="requests">Demandes de création</TabsTrigger>
          <TabsTrigger value="access">Gestion des accès</TabsTrigger>
        </TabsList>
        
        <TabsContent value="users">
          <UsersList />
        </TabsContent>
        
        <TabsContent value="requests">
          <UserCreationManager />
        </TabsContent>
        
        <TabsContent value="access">
          <UserAccessManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}
