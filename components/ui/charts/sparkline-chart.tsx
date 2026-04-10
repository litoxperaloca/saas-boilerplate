import { useId } from 'react';
import { cn } from '@/lib/utils';

interface SparklineChartProps {
  data: number[];
  className?: string;
  height?: number;
  color?: string;
  strokeWidth?: number;
  showArea?: boolean;
  emptyLabel?: string;
}

const clampValue = (value: number) => (Number.isFinite(value) ? value : 0);

export function SparklineChart({
  data,
  className,
  height = 52,
  color = 'var(--accent)',
  strokeWidth = 2,
  showArea = true,
  emptyLabel = 'No data',
}: SparklineChartProps) {
  const gradientId = useId().replace(/:/g, '');
  const values = data.map(clampValue);

  if (values.length === 0) {
    return (
      <div className={cn('flex h-14 items-center justify-center text-xs text-[var(--text-secondary)]', className)}>
        {emptyLabel}
      </div>
    );
  }

  const padding = 4;
  const viewWidth = Math.max(120, values.length * 28);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const pointForIndex = (index: number) => {
    const x = values.length === 1 ? viewWidth / 2 : (index / (values.length - 1)) * viewWidth;
    const normalized = (values[index] - min) / range;
    const y = height - padding - normalized * (height - padding * 2);
    return { x, y };
  };

  const points = values.map((_, index) => pointForIndex(index));
  const linePath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(' ');

  const lastPoint = points[points.length - 1];
  const firstPoint = points[0];
  const areaPath = `${linePath} L ${lastPoint.x.toFixed(2)} ${(height - padding).toFixed(2)} L ${firstPoint.x.toFixed(2)} ${(height - padding).toFixed(2)} Z`;

  return (
    <div className={cn('w-full overflow-hidden rounded-md border border-[var(--border-color)] bg-[var(--surface-muted)]/50 p-2', className)}>
      <svg viewBox={`0 0 ${viewWidth} ${height}`} className="h-auto w-full" role="img" aria-label="Sparkline chart">
        <defs>
          <linearGradient id={`spark-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.4" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {showArea ? <path d={areaPath} fill={`url(#spark-${gradientId})`} /> : null}
        <path d={linePath} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
