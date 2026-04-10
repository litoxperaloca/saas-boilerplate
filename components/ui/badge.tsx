import * as React from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const badgeVariantClassMap: Record<BadgeVariant, string> = {
  neutral: 'bg-[var(--surface-muted)] text-[var(--text-secondary)]',
  success: 'bg-emerald-500/15 text-emerald-700',
  warning: 'bg-amber-500/20 text-amber-700',
  danger: 'bg-red-500/15 text-red-700',
  info: 'bg-sky-500/15 text-sky-700',
};

export function Badge({ className, variant = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold',
        badgeVariantClassMap[variant],
        className,
      )}
      {...props}
    />
  );
}
