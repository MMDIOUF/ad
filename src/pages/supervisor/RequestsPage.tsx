import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import UserRequestsManager from "@/components/supervisor/UserRequestsManager";
import MonEquipePage from "@/components/supervisor/MonEquipePage";

export default function RequestsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("demandes");
  const location = useLocation();
  const navigate = useNavigate();
  
  // Récupérer l'onglet à partir des paramètres d'URL si présent
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam === 'equipe' || tabParam === 'demandes') {
      setActiveTab(tabParam);
    }
  }, [location]);  
  
  // Mettre à jour l'URL lorsque l'onglet change
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    navigate(`/supervisor/requests?tab=${value}`, { replace: true });
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Gestion des utilisateurs</h1>
          <p className="text-muted-foreground">
            Créez de nouveaux utilisateurs et suivez vos demandes
          </p>
        </div>
      </div>
      
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="mb-6">
          <TabsTrigger value="demandes">Mes demandes</TabsTrigger>
          <TabsTrigger value="equipe">Mon équipe</TabsTrigger>
        </TabsList>
        
        <TabsContent value="demandes">
          <UserRequestsManager />
        </TabsContent>
        
        <TabsContent value="equipe">
          <MonEquipePage />
        </TabsContent>
      </Tabs>
    </div>
  );
}
