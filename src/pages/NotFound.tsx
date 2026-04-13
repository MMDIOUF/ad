import { Layout } from "@/components/Layout";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft, History } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, getDashboardPath } = useAuth();
  const [previousLocation, setPreviousLocation] = useState<string | null>(null);

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
    
    // Capturer la page précédente de l'historique si disponible
    if (window.history.state && window.history.state.idx > 0) {
      setPreviousLocation(document.referrer || null);
    }
  }, [location.pathname]);

  return (
    <Layout>
      <div className="min-h-[60vh] flex items-center justify-center bg-[hsl(40_22%_97%)] p-4">
        <div className="w-full max-w-sm md:max-w-md rounded-2xl border border-border/80 bg-card p-6 shadow-[0_20px_40px_-12px_hsl(215_40%_8%/0.1)] md:p-8">
          <div className="text-center space-y-6">
            <div className="space-y-2">
              <h1 className="text-5xl md:text-6xl font-bold text-primary">404</h1>
              <h2 className="text-xl md:text-2xl font-semibold text-foreground">Page non trouvée</h2>
              <p className="text-muted-foreground max-w-md mx-auto text-sm md:text-base leading-relaxed">
                L&apos;adresse demandée est introuvable ou a été retirée du service. Vérifiez l&apos;URL ou
                revenez à votre espace personnel.
              </p>
            </div>
            
            <div className="flex flex-wrap gap-3 justify-center">
              <Button onClick={() => navigate(-1)} variant="outline" className="min-h-[44px] px-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Retour
              </Button>
              {previousLocation && (
                <Button onClick={() => window.history.go(-2)} variant="outline" className="min-h-[44px] px-4">
                  <History className="mr-2 h-4 w-4" />
                  Page précédente
                </Button>
              )}
              <Button 
                onClick={() => navigate(isAuthenticated ? getDashboardPath(user?.role) : '/', { replace: true })}
                className="min-h-[44px] px-4"
              >
                <Home className="mr-2 h-4 w-4" />
                {isAuthenticated ? 'Tableau de bord' : 'Accueil'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default NotFound;
