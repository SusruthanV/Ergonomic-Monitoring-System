import { HTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';
import { useI18n } from '../../i18n';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  dot?: boolean;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = 'default', size = 'md', dot = false, className = '', children, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center gap-1.5 font-medium rounded-full border transition-colors';

    const variantStyles = {
      default: 'bg-white/[0.06] text-dark-300 border-white/[0.1]',
      primary: 'bg-primary-500/15 text-primary-300 border-primary-500/20',
      secondary: 'bg-violet-500/15 text-violet-300 border-violet-500/20',
      success: 'bg-secondary-500/15 text-secondary-300 border-secondary-500/20',
      warning: 'bg-accent-500/15 text-accent-300 border-accent-500/20',
      danger: 'bg-red-500/15 text-red-300 border-red-500/20',
      outline: 'bg-transparent text-dark-300 border-white/[0.15]',
    };

    const sizeStyles = {
      sm: 'px-2 py-0.5 text-[10px] gap-1',
      md: 'px-2.5 py-1 text-xs gap-1.5',
      lg: 'px-3 py-1.5 text-sm gap-2',
    };

    return (
      <span
        ref={ref}
        className={clsx(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {dot && (
          <span
            className={clsx(
              'rounded-full',
              variant === 'default' && 'bg-dark-400',
              variant === 'primary' && 'bg-primary-400',
              variant === 'secondary' && 'bg-violet-400',
              variant === 'success' && 'bg-secondary-400',
              variant === 'warning' && 'bg-accent-400',
              variant === 'danger' && 'bg-red-400',
              variant === 'outline' && 'bg-dark-400',
              size === 'sm' && 'w-1.5 h-1.5',
              size === 'md' && 'w-2 h-2',
              size === 'lg' && 'w-2.5 h-2.5'
            )}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';

export interface StatusBadgeProps {
  status: 'active' | 'inactive' | 'pending' | 'success' | 'error' | 'warning';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const statusConfig = {
  active: { variant: 'success' as const, labelKey: 'common.status.active', dot: true },
  inactive: { variant: 'default' as const, labelKey: 'common.status.inactive', dot: true },
  pending: { variant: 'warning' as const, labelKey: 'common.status.pending', dot: true },
  success: { variant: 'success' as const, labelKey: 'common.status.success', dot: true },
  error: { variant: 'danger' as const, labelKey: 'common.status.error', dot: true },
  warning: { variant: 'warning' as const, labelKey: 'common.status.warning', dot: true },
};

export function StatusBadge({ status, size = 'md', className }: StatusBadgeProps) {
  const config = statusConfig[status];
  const { t } = useI18n();
  return <Badge variant={config.variant} size={size} dot={config.dot} className={className}>{t(config.labelKey)}</Badge>;
}