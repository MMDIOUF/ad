import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

/**
 * MobileDetector - Composant qui détecte automatiquement si l'utilisateur
 * est sur mobile et redirige vers les pages mobile dédiées
 */
export function MobileDetector() {
  const navigate = useNavigate();
  const location = useLocation();
  const { shouldUseMobileLayout, isMobile } = useResponsiveLayout();

  useEffect(() => {
    // Ne rediriger que si on est sur une route principale (pas /m/*)
    if (shouldUseMobileLayout && !location.pathname.startsWith('/m/')) {
      // Mapper les routes desktop vers mobile
      const mobileRoutes: Record<string, string> = {
        '/': '/m',
        '/tasks': '/m/tasks',
        '/messages': '/m/messages',
      };

      const mobileRoute = mobileRoutes[location.pathname];
      if (mobileRoute && location.pathname !== mobileRoute) {
        navigate(mobileRoute, { replace: true });
      }
    }
  }, [shouldUseMobileLayout, location.pathname, navigate]);

  return null;
}

export default MobileDetector;
