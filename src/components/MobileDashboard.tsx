import { ReactNode } from 'react';
import { useMobileOptimization } from '@/hooks/use-mobile-optimization';
import { MobileNav } from '@/components/MobileNav';

interface MobileDashboardProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

export function MobileDashboard({ children, title, subtitle }: MobileDashboardProps) {
  const { isMobile, isTablet } = useMobileOptimization();

  if (!isMobile && !isTablet) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-primary/5">
      <MobileNav currentPath={window.location.pathname} />
      
      <div className="pt-16 pb-20 px-4">
        {/* En-tête de page */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">{title}</h1>
          {subtitle && (
            <p className="text-sm text-gray-600">{subtitle}</p>
          )}
        </div>

        {/* Contenu adapté mobile */}
        <div className="space-y-4">
          {children}
        </div>
      </div>
    </div>
  );
}
