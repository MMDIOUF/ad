import { ReactNode } from 'react';
import { useMobileOptimization } from '@/hooks/use-mobile-optimization';

interface MobileGridProps {
  children: ReactNode;
  cols?: 1 | 2;
  gap?: 'small' | 'medium' | 'large';
}

export function MobileGrid({ children, cols = 1, gap = 'medium' }: MobileGridProps) {
  const { isMobile } = useMobileOptimization();

  const gridClasses = {
    1: 'grid-cols-1',
    2: isMobile ? 'grid-cols-1' : 'grid-cols-2'
  };

  const gapClasses = {
    small: 'gap-2',
    medium: 'gap-4',
    large: 'gap-6'
  };

  return (
    <div className={`grid ${gridClasses[cols]} ${gapClasses[gapClasses[gap as keyof typeof gapClasses]]}`}>
      {children}
    </div>
  );
}
