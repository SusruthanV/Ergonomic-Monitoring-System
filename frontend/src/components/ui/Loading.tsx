import { HTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rectangular' | 'card';
  width?: string | number;
  height?: string | number;
  lines?: number;
}

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  ({ variant = 'rectangular', width, height, lines = 1, className = '', style, ...props }, ref) => {
    const baseStyles = 'animate-shimmer rounded-xl';
    const variantStyles = {
      text: 'h-4 rounded',
      circular: 'rounded-full',
      rectangular: 'rounded-xl',
      card: 'rounded-2xl',
    };

    const content = Array.from({ length: lines }).map((_, i) => (
      <div
        key={i}
        ref={i === 0 ? ref : undefined}
        className={clsx(baseStyles, variantStyles[variant], className)}
        style={{
          ...(i === 0 ? style : {}),
          width: width || (variant === 'text' ? '100%' : undefined),
          height: height || (variant === 'text' ? '1rem' : variant === 'circular' ? '48px' : undefined),
          marginBottom: lines > 1 && i < lines - 1 ? '0.75rem' : 0,
        }}
        {...(i === 0 ? props : {})}
      />
    ));

    return lines > 1 ? <div className="space-y-3">{content}</div> : content[0];
  }
);

Skeleton.displayName = 'Skeleton';

interface CardSkeletonProps {
  variant?: 'default' | 'score' | 'chart' | 'list';
  className?: string;
}

export function CardSkeleton({ variant = 'default', className }: CardSkeletonProps) {
  const variants = {
    default: (
      <div className="glass-card-premium space-y-4">
        <Skeleton variant="rectangular" height="24" width="40%" />
        <Skeleton variant="rectangular" height="16" width="60%" />
        <Skeleton variant="rectangular" height="16" width="80%" />
        <Skeleton variant="rectangular" height="16" width="100%" />
        <Skeleton variant="rectangular" height="16" width="70%" />
      </div>
    ),
    score: (
      <div className="glass-card-premium p-8 flex flex-col items-center justify-center space-y-4">
        <Skeleton variant="circular" width={96} height={96} />
        <Skeleton variant="text" width="80px" />
        <div className="grid grid-cols-3 gap-4 w-full">
          <Skeleton variant="rectangular" height="48" />
          <Skeleton variant="rectangular" height="48" />
          <Skeleton variant="rectangular" height="48" />
        </div>
      </div>
    ),
    chart: (
      <div className="glass-card-premium">
        <div className="flex items-center justify-between mb-4">
          <Skeleton variant="text" width="120px" />
          <Skeleton variant="text" width="80px" />
        </div>
        <Skeleton variant="rectangular" height={200} />
      </div>
    ),
    list: (
      <div className="glass-card-premium space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton variant="text" width="100px" />
          <Skeleton variant="text" width="60px" />
        </div>
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02]">
              <div className="flex items-center gap-3">
                <Skeleton variant="circular" width={40} height={40} />
                <div className="space-y-1">
                  <Skeleton variant="text" width="100px" />
                  <Skeleton variant="text" width="80px" />
                </div>
              </div>
              <Skeleton variant="text" width="50px" />
            </div>
          ))}
        </div>
      </div>
    ),
  };

  return <div className={className}>{variants[variant]}</div>;
}

interface PageSkeletonProps {
  sections?: number;
  className?: string;
}

export function PageSkeleton({ sections = 4, className }: PageSkeletonProps) {
  return (
    <div className={clsx('space-y-6', className)}>
      <div className="flex items-center justify-between">
        <Skeleton variant="text" width="200px" height="32" />
        <Skeleton variant="rectangular" width="120px" height="40" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <CardSkeleton key={i} variant="default" />
        ))}
      </div>
      {[...Array(sections)].map((_, i) => (
        <div key={i} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <CardSkeleton variant={i % 2 === 0 ? 'chart' : 'score'} />
          <CardSkeleton variant="list" />
        </div>
      ))}
    </div>
  );
}

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Spinner({ size = 'md', className }: SpinnerProps) {
  const sizeStyles = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-10 w-10',
  };

  return (
    <svg
      className={clsx('animate-spin text-primary-400', sizeStyles[size], className)}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
      role="status"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <circle className="opacity-75" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="31.4 31.4" />
    </svg>
  );
}

interface LoadingOverlayProps {
  isLoading: boolean;
  children: React.ReactNode;
  message?: string;
}

export function LoadingOverlay({ isLoading, children, message }: LoadingOverlayProps) {
  return (
    <div className="relative">
      {children}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-dark-950/80 backdrop-blur-sm z-10 rounded-2xl">
          <div className="flex flex-col items-center gap-4 glass-card-premium p-8">
            <Spinner size="lg" />
            {message && <p className="text-sm text-dark-400">{message}</p>}
          </div>
        </div>
      )}
    </div>
  );
}