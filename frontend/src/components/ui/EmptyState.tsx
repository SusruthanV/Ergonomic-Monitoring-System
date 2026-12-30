import { HTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';
import { Button } from './Button';
import { useI18n } from '../../i18n';

export interface EmptyStateProps extends HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary';
  };
  size?: 'sm' | 'md' | 'lg';
}

export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  ({ icon, title, description, action, size = 'md', className = '', children, ...props }, ref) => {
    const sizeStyles = {
      sm: 'py-8 px-4',
      md: 'py-12 px-6',
      lg: 'py-16 px-8',
    };

    const iconSizes = {
      sm: 'w-12 h-12',
      md: 'w-16 h-16',
      lg: 'w-20 h-20',
    };

    return (
      <div
        ref={ref}
        className={clsx('empty-state', sizeStyles[size], className)}
        {...props}
      >
        {icon && (
          <div className={clsx('empty-state-icon flex items-center justify-center mx-auto', iconSizes[size])}>
            {icon}
          </div>
        )}
        <h3 className={clsx('empty-state-title', size === 'sm' && 'text-base', size === 'lg' && 'text-xl')}>
          {title}
        </h3>
        {description && (
          <p className={clsx('empty-state-description', size === 'sm' && 'text-xs', size === 'lg' && 'text-base')}>
            {description}
          </p>
        )}
        {action && (
          <Button variant={action.variant || 'primary'} onClick={action.onClick} size={size === 'sm' ? 'sm' : 'md'}>
            {action.label}
          </Button>
        )}
        {children}
      </div>
    );
  }
);

EmptyState.displayName = 'EmptyState';

export interface ErrorStateProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ErrorState = forwardRef<HTMLDivElement, ErrorStateProps>(
  ({ title, message, onRetry, retryLabel, size = 'md', className = '', ...props }, ref) => {
    const { t } = useI18n();
    const resolvedTitle = title ?? t('common.error');
    const resolvedRetryLabel = retryLabel ?? t('common.tryAgain');
    const sizeStyles = {
      sm: 'py-8 px-4',
      md: 'py-12 px-6',
      lg: 'py-16 px-8',
    };

    return (
      <div
        ref={ref}
        className={clsx('empty-state', sizeStyles[size], className)}
        {...props}
      >
        <div className={clsx('empty-state-icon flex items-center justify-center mx-auto bg-red-500/10 border-red-500/20')}>
          <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h3 className={clsx('empty-state-title', size === 'sm' && 'text-base', size === 'lg' && 'text-xl')}>
          {resolvedTitle}
        </h3>
        {message && (
          <p className={clsx('empty-state-description', size === 'sm' && 'text-xs', size === 'lg' && 'text-base')}>
            {message}
          </p>
        )}
        {onRetry && (
          <Button variant="primary" onClick={onRetry} size={size === 'sm' ? 'sm' : 'md'}>
            {resolvedRetryLabel}
          </Button>
        )}
      </div>
    );
  }
);

ErrorState.displayName = 'ErrorState';