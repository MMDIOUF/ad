import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, ShieldAlert, FileText, CheckSquare, MessageSquare, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { InstitutionalPageShell } from "@/components/institutional";

const Unauthorized = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const getSafeRedirect = () => {
    if (!user) return "/";
    if (user.role === "Super Admin" || user.role === "Admin") return "/admin/dashboard";
    if (user.role === "Superviseur") return "/supervisor/dashboard";
    return "/tasks";
  };

  const getRoleSpecificText = () => {
    if (!user) return { title: "", content: "" };
    if (user.role === "Super Admin" || user.role === "Admin") {
      return {
        title: "Restriction d'accès",
        content:
          "La ressource sollicitée ne correspond pas aux attributions de votre fonction ou à votre niveau d'habilitation.",
      };
    }
    if (user.role === "Superviseur") {
      return {
        title: "Espace réservé",
        content:
          "Cette section est réservée aux profils d'administration centrale. Votre espace superviseur reste accessible depuis l'accueil.",
      };
    }
    return {
      title: "Habilitation insuffisante",
      content:
        "Votre profil ne permet pas d'accéder à cette fonction. Pour toute évolution de droits, adressez-vous à votre responsable hiérarchique.",
    };
  };

  const roleText = getRoleSpecificText();

  return (
    <InstitutionalPageShell kicker="Restriction de sécurité" showSeal size="wide">
      <CardHeader className="border-b border-border/60 px-0 pb-4 pt-0">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-destructive" />
          <CardTitle className="text-lg">Accès non autorisé</CardTitle>
        </div>
        <CardDescription>{roleText.title}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6 px-0 pt-4">
        <Alert variant="destructive" className="text-left">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Refus d&apos;accès</AlertTitle>
          <AlertDescription>{roleText.content}</AlertDescription>
        </Alert>

        {user?.role !== "Super Admin" && user?.role !== "Admin" && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Fonctions habituellement ouvertes à votre profil</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-muted/30 p-3">
                <MessageSquare className="h-4 w-4 text-primary" />
                <span className="text-sm">Messagerie interne</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-muted/30 p-3">
                <CheckSquare className="h-4 w-4 text-primary" />
                <span className="text-sm">Tâches et pointage</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-muted/30 p-3">
                <FileText className="h-4 w-4 text-primary" />
                <span className="text-sm">Documents</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-muted/30 p-3">
                <Settings className="h-4 w-4 text-primary" />
                <span className="text-sm">Paramètres du compte</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap justify-center gap-2 border-t border-border/60 px-0 pt-6 sm:justify-start">
        <Button onClick={() => navigate(-1)} variant="outline">
          Page précédente
        </Button>
        <Button onClick={() => navigate(getSafeRedirect())}>Retour à mon espace</Button>
      </CardFooter>
    </InstitutionalPageShell>
  );
};

export default Unauthorized;
