import { ReactNode } from 'react';
import { useMobileOptimization } from '@/hooks/use-mobile-optimization';
import { MobileCard } from '@/components/MobileCard';
import { MobileGrid } from '@/components/MobileGrid';
import { 
  BarChart3, 
  Users, 
  FileText, 
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Target
} from 'lucide-react';

interface MobileKPIProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  color?: 'blue' | 'green' | 'red' | 'yellow';
}

export function MobileKPI({ 
  title, 
  value, 
  subtitle, 
  icon, 
  trend, 
  color = 'blue' 
}: MobileKPIProps) {
  const { isMobile } = useMobileOptimization();

  const colorClasses = {
    blue: 'border-primary/15 bg-primary/5 text-primary',
    green: 'bg-green-50 text-green-600 border-green-100',
    red: 'bg-red-50 text-red-600 border-red-100',
    yellow: 'bg-yellow-50 text-yellow-600 border-yellow-100'
  };

  if (!isMobile) {
    return (
      <div className="p-4 bg-white rounded-lg border border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
            {subtitle && (
              <p className="text-xs text-gray-500">{subtitle}</p>
            )}
          </div>
          {icon && (
            <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
              {icon}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <MobileCard 
      title={title}
      subtitle={subtitle}
      icon={icon}
      className={colorClasses[color]}
    >
      <div className="text-center">
        <div className="text-3xl font-bold mb-2">{value}</div>
        {trend && (
          <div className={`flex items-center justify-center gap-1 text-sm ${
            trend.isPositive ? 'text-green-600' : 'text-red-600'
          }`}>
            <TrendingUp className="w-4 h-4" />
            {trend.value}
          </div>
        )}
      </div>
    </MobileCard>
  );
}

export function MobileStatsGrid({ children }: { children: ReactNode }) {
  const { isMobile } = useMobileOptimization();

  if (!isMobile) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {children}
      </div>
    );
  }

  return (
    <MobileGrid cols={1} gap="medium">
      {children}
    </MobileGrid>
  );
}
