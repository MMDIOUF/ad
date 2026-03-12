import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
// Les composants de tableau de bord sont chargés dynamiquement via le routeur
// Les imports directs ne sont pas nécessaires ici

export default function DashboardWrapper() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Redirection basée sur le rôle
    if (!user) {
      navigate('/login');
      return;
    }

    // Redirection vers le tableau de bord approprié
    if (user.role === 'Admin' || user.role === 'Super Admin') {
      navigate('/admin/dashboard', { replace: true });
    } else if (user.role === 'Superviseur') {
      navigate('/supervisor/dashboard', { replace: true }); // Correction du chemin
    } else if (user.role === 'TA') {
      navigate('/ta/dashboard', { replace: true });
    } else {
      // Redirection par défaut pour les autres rôles vers leur profil personnalisé
      navigate('/user/profile', { replace: true });
    }
  }, [user, navigate]);

  // Afficher un indicateur de chargement pendant la redirection
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>
  );
}
