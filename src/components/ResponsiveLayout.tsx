import { ReactNode } from 'react';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { MobileNav } from '@/components/MobileNav';

interface ResponsiveLayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  showMobileNav?: boolean;
}

export function ResponsiveLayout({ 
  children, 
  title, 
  subtitle, 
  showMobileNav = true 
}: ResponsiveLayoutProps) {
  const { shouldUseMobileLayout, isMobile, isTablet, orientation } = useResponsiveLayout();

  // Si desktop, retourner le contenu normal
  if (!shouldUseMobileLayout) {
    return <>{children}</>;
  }

  // Layout mobile/tablette
  return (
    <div className={`
      min-h-screen bg-gradient-to-br from-slate-50 to-primary/5
      ${orientation === 'landscape' ? 'mobile-landscape' : ''}
    `}>
      {showMobileNav && <MobileNav currentPath={window.location.pathname} />}
      
      <div className={`
        pt-16 pb-20 px-4
        ${orientation === 'landscape' ? 'mobile-content' : ''}
      `}>
        {/* En-tête de page optionnel */}
        {(title || subtitle) && (
          <div className="mb-6">
            {title && (
              <h1 className={`
                text-2xl font-bold text-gray-900 mb-1
                ${isMobile ? 'text-center' : ''}
              `}>
                {title}
              </h1>
            )}
            {subtitle && (
              <p className={`
                text-sm text-gray-600
                ${isMobile ? 'text-center' : ''}
              `}>
                {subtitle}
              </p>
            )}
          </div>
        )}

        {/* Contenu adapté */}
        <div className="space-y-4">
          {children}
        </div>
      </div>
    </div>
  );
}
