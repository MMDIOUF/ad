import { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useMobileOptimization } from '@/hooks/use-mobile-optimization';

interface MobileCardProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  badge?: string | number;
  action?: {
    label: string;
    onClick: () => void;
  };
  children?: ReactNode;
  className?: string;
}

export function MobileCard({ 
  title, 
  subtitle, 
  icon, 
  badge, 
  action, 
  children, 
  className = '' 
}: MobileCardProps) {
  const { isMobile } = useMobileOptimization();

  const cardClass = isMobile 
    ? 'rounded-2xl shadow-sm border-0 bg-white'
    : 'rounded-lg shadow-md border';

  return (
    <Card className={`${cardClass} ${className} overflow-hidden`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {icon && (
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                {icon}
              </div>
            )}
            <div>
              <CardTitle className="text-lg font-semibold">{title}</CardTitle>
              {subtitle && (
                <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {badge && (
              <Badge variant="secondary" className="text-xs">
                {badge}
              </Badge>
            )}
            {action && (
              <Button 
                size="sm" 
                variant="ghost"
                onClick={action.onClick}
                className="p-2 h-8 w-8"
              >
                {action.label}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      
      {children && (
        <CardContent className="pt-0">
          {children}
        </CardContent>
      )}
    </Card>
  );
}
