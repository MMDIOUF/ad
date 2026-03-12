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
      <div className="min-h-[60vh] flex items-center justify-center bg-gradient-to-br from-slate-900 to-blue-950 p-4">
        <div className="w-full max-w-sm md:max-w-md bg-white rounded-2xl shadow-2xl p-6 md:p-8">
          <div className="text-center space-y-6">
            <div className="space-y-2">
              <h1 className="text-5xl md:text-6xl font-bold text-primary">404</h1>
              <h2 className="text-xl md:text-2xl font-semibold text-foreground">Page non trouvée</h2>
              <p className="text-muted-foreground max-w-md mx-auto text-sm md:text-base">
                La page que vous recherchez n'existe pas ou a été déplacée.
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
                className="min-h-[44px] px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm md:text-base"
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
