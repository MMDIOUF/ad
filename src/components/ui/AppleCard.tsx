import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface AppleCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
  glass?: boolean;
  hover?: boolean;
  padding?: 'sm' | 'md' | 'lg' | 'xl';
}

export const AppleCard = React.forwardRef<HTMLDivElement, AppleCardProps>(
  ({ className, variant = 'default', glass = true, hover = true, padding = 'xl', children, ...props }, ref) => {
    const paddingClasses = {
      sm: 'p-3',
      md: 'p-4',
      lg: 'p-5',
      xl: 'p-6'
    } as const;

    return (
      <div
        ref={ref}
        className={cn(
          'apple-card',
          variant !== 'default' && variant,
          glass && 'glass',
          hover && 'hover-lift',
          paddingClasses[padding],
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
AppleCard.displayName = 'AppleCard';

interface StatCardProps {
  title: string;
  value: string | number;
  unit?: string;
  change?: {
    value: number;
    isPositive: boolean;
  };
  icon?: LucideIcon;
  color?: 'blue' | 'purple' | 'pink' | 'green' | 'orange';
  chart?: React.ReactNode;
  progress?: number;
  subtitle?: string;
}

export function StatCard({
  title,
  value,
  unit,
  change,
  icon: Icon,
  color = 'blue',
  chart,
  progress,
  subtitle
}: StatCardProps) {
  const colorClasses = {
    blue: 'from-blue-500 to-indigo-500',
    purple: 'from-purple-500 to-pink-500',
    pink: 'from-pink-500 to-rose-500',
    green: 'from-green-500 to-emerald-500',
    orange: 'from-orange-500 to-yellow-500'
  } as const;

  return (
    <div className="stat-card">
      <div className="stat-card-header">
        <div className="flex-1">
          <h3 className="stat-card-title">{title}</h3>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="stat-card-value">{value}</span>
            {unit && <span className="text-sm text-gray-500">{unit}</span>}
          </div>
          {subtitle && (
            <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
          )}
          {change && (
            <div className={cn('stat-card-change', !change.isPositive && 'negative')}>
              {change.isPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              <span>{Math.abs(change.value)}%</span>
            </div>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              'h-12 w-12 rounded-xl bg-gradient-to-br flex items-center justify-center',
              colorClasses[color]
            )}
          >
            <Icon className="h-6 w-6 text-white" />
          </div>
        )}
      </div>
      {progress !== undefined && (
        <div className="mt-4">
          <div className="flex justify-between text-xs text-gray-600 mb-1">
            <span>Progression</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={cn('h-full bg-gradient-to-r', colorClasses[color])}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}
      {chart && <div className="stat-card-chart">{chart}</div>}
    </div>
  );
}

interface ActivityCardProps {
  icon: LucideIcon;
  title: string;
  value: string | number;
  subtitle?: string;
  color?: 'blue' | 'purple' | 'pink' | 'green' | 'orange';
  onClick?: () => void;
}

export function ActivityCard({
  icon: Icon,
  title,
  value,
  subtitle,
  color = 'blue',
  onClick
}: ActivityCardProps) {
  const colorClasses = {
    blue: 'from-blue-500/20 to-indigo-500/20 border-blue-500/30',
    purple: 'from-purple-500/20 to-pink-500/20 border-purple-500/30',
    pink: 'from-pink-500/20 to-rose-500/20 border-pink-500/30',
    green: 'from-green-500/20 to-emerald-500/20 border-green-500/30',
    orange: 'from-orange-500/20 to-yellow-500/20 border-orange-500/30'
  } as const;

  const iconColorClasses = {
    blue: 'from-blue-500 to-indigo-500',
    purple: 'from-purple-500 to-pink-500',
    pink: 'from-pink-500 to-rose-500',
    green: 'from-green-500 to-emerald-500',
    orange: 'from-orange-500 to-yellow-500'
  } as const;

  return (
    <div
      onClick={onClick}
      className={cn(
        'relative p-6 rounded-2xl bg-gradient-to-br border backdrop-blur-lg',
        colorClasses[color],
        'transition-all duration-300 hover:scale-105 hover:shadow-xl',
        onClick && 'cursor-pointer'
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div
            className={cn(
              'h-10 w-10 rounded-xl bg-gradient-to-br flex items-center justify-center mb-3',
              iconColorClasses[color]
            )}
          >
            <Icon className="h-5 w-5 text-white" />
          </div>
          <h3 className="text-sm font-semibold text-gray-700 mb-1">{title}</h3>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}

interface DashboardGridProps {
  children: React.ReactNode;
  columns?: 1 | 2 | 3 | 4;
}

export function DashboardGrid({ children, columns = 3 }: DashboardGridProps) {
  const gridClasses = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
  } as const;

  return <div className={cn('grid gap-6', gridClasses[columns])}>{children}</div>;
}
