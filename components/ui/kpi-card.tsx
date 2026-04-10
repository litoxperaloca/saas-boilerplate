import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';

export type KpiTrendDirection = 'up' | 'down' | 'neutral';

export interface KpiTrend {
  label: string;
  direction?: KpiTrendDirection;
}

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: KpiTrend;
  icon?: ReactNode;
  className?: string;
}

const trendClassMap: Record<KpiTrendDirection, string> = {
  up: 'text-emerald-700 bg-emerald-500/15',
  down: 'text-red-700 bg-red-500/15',
  neutral: 'text-[var(--text-secondary)] bg-[var(--surface-muted)]',
};

export function KpiCard({ title, value, subtitle, trend, icon, className }: KpiCardProps) {
  const direction = trend?.direction || 'neutral';

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              {title}
            </p>
            <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{value}</p>
            {subtitle ? <p className="mt-1 text-xs text-[var(--text-secondary)]">{subtitle}</p> : null}
          </div>
          {icon ? (
            <div className="rounded-md border border-[var(--border-color)] bg-[var(--surface-muted)] p-2 text-[var(--text-secondary)]">
              {icon}
            </div>
          ) : null}
        </div>

        {trend ? (
          <div className="mt-3">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                trendClassMap[direction],
              )}
            >
              {direction === 'up' ? <ArrowUpRight size={12} /> : null}
              {direction === 'down' ? <ArrowDownRight size={12} /> : null}
              {direction === 'neutral' ? <Minus size={12} /> : null}
              {trend.label}
            </span>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
