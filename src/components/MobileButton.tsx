import { ReactNode } from 'react';
import { useMobileOptimization } from '@/hooks/use-mobile-optimization';

interface MobileButtonProps {
  children: ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  icon?: ReactNode;
  className?: string;
}

export function MobileButton({ 
  children, 
  onClick, 
  variant = 'primary', 
  size = 'md', 
  disabled = false, 
  icon,
  className = '' 
}: MobileButtonProps) {
  const { isMobile } = useMobileOptimization();

  const baseClasses = isMobile 
    ? 'min-h-[44px] min-w-[44px] touch-action-manipulation active:scale-95'
    : '';

  const variantClasses = {
    primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
    danger: 'bg-red-600 text-white hover:bg-red-700'
  };

  const sizeClasses = {
    sm: isMobile ? 'px-3 py-2 text-sm' : 'px-3 py-1.5 text-sm',
    md: isMobile ? 'px-4 py-3 text-base' : 'px-4 py-2 text-base',
    lg: isMobile ? 'px-6 py-4 text-lg' : 'px-6 py-3 text-lg'
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        inline-flex items-center justify-center gap-2 rounded-lg font-medium
        transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary
        ${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-lg'}
      `}
    >
      {icon && <span className="flex-shrink-0">{icon}</span>}
      {children}
    </button>
  );
}
