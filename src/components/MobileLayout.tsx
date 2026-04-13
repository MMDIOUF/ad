import { ReactNode } from 'react';
import { useMobileOptimization } from '@/hooks/use-mobile-optimization';

interface MobileLayoutProps {
  children: ReactNode;
}

export function MobileLayout({ children }: MobileLayoutProps) {
  const { isMobile, isTablet } = useMobileOptimization();

  if (!isMobile && !isTablet) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-primary/5">
      <div className="mobile-container">
        {children}
      </div>
    </div>
  );
}
