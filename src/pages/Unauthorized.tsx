import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, ShieldAlert, FileText, CheckSquare, MessageSquare, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const Unauthorized = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Déterminer où diriger l'utilisateur en fonction de son rôle
  const getSafeRedirect = () => {
    if (!user) return '/';
    
    if (user.role === 'Super Admin' || user.role === 'Admin') {
      return '/admin/dashboard';
    } else if (user.role === 'Superviseur') {
      return '/supervisor/dashboard';
    } else {
      // TA et autres rôles
      return '/tasks';
    }
  };

  // Texte adapté au rôle de l'utilisateur
  const getRoleSpecificText = () => {
    if (!user) return { title: "", content: "" };
    
    if (user.role === 'Super Admin' || user.role === 'Admin') {
      return {
        title: "Erreur de navigation",
        content: "Vous avez tenté d'accéder à une page non associée à votre rôle d'administrateur."
      };
    } else if (user.role === 'Superviseur') {
      return {
        title: "Accès limité",
        content: "Cette page est réservée aux administrateurs. En tant que superviseur, vous avez accès à la plupart des fonctionnalités mais certaines sont restreintes."
      };
    } else {
      return {
        title: "Fonctionnalité non disponible",
        content: "Cette fonctionnalité n'est pas disponible avec votre niveau d'accès actuel. Vous pouvez utiliser la messagerie, les tâches et les documents."
      };
    }
  };

  const roleText = getRoleSpecificText();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-blue-950 p-4">
      <div className="w-full max-w-sm md:max-w-md bg-white rounded-2xl shadow-2xl">
      <Card className="w-full shadow-none border-0">
        <CardHeader className="bg-red-50 border-b">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-600" />
            <CardTitle>Accès non autorisé</CardTitle>
          </div>
          <CardDescription>{roleText.title}</CardDescription>
        </CardHeader>
        
        <CardContent className="pt-6 pb-4">
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Accès refusé</AlertTitle>
            <AlertDescription>
              {roleText.content}
            </AlertDescription>
          </Alert>
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Fonctionnalités auxquelles vous avez accès :</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {user?.role !== 'Super Admin' && user?.role !== 'Admin' && (
                <>
                  <div className="flex items-center gap-2 p-2 border rounded-md">
                    <MessageSquare className="h-4 w-4 text-blue-600" />
                    <span className="text-sm">Messages</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 border rounded-md">
                    <CheckSquare className="h-4 w-4 text-green-600" />
                    <span className="text-sm">Tâches</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 border rounded-md">
                    <FileText className="h-4 w-4 text-amber-600" />
                    <span className="text-sm">Documents</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 border rounded-md">
                    <Settings className="h-4 w-4 text-gray-600" />
                    <span className="text-sm">Paramètres du compte</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </CardContent>
        
        <CardFooter className="bg-gray-50 border-t pt-4 flex flex-wrap gap-2 justify-center md:justify-start">
          <Button onClick={() => navigate(-1)} variant="outline" className="mr-2">
            Retour à la page précédente
          </Button>
          <Button onClick={() => navigate(getSafeRedirect())}>
            Aller à ma page d'accueil
          </Button>
        </CardFooter>
      </Card>
      </div>
    </div>
  );
};

export default Unauthorized;
