import { cn } from '@/lib/utils';

export interface BarChartDatum {
  label: string;
  value: number;
  color?: string;
}

interface BarChartProps {
  data: BarChartDatum[];
  className?: string;
  height?: number;
  showValues?: boolean;
  emptyLabel?: string;
}

export function BarChart({
  data,
  className,
  height = 240,
  showValues = true,
  emptyLabel = 'No data',
}: BarChartProps) {
  if (data.length === 0) {
    return (
      <div className={cn('flex h-56 items-center justify-center text-sm text-[var(--text-secondary)]', className)}>
        {emptyLabel}
      </div>
    );
  }

  const max = Math.max(...data.map((item) => item.value), 1);
  const labelStep = data.length > 10 ? Math.ceil(data.length / 8) : 1;

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-end gap-2 overflow-x-auto pb-1" style={{ height: `${height}px` }}>
        {data.map((item, index) => {
          const ratio = Math.max(0, item.value) / max;
          const barHeight = Math.max(6, ratio * (height - 36));
          return (
            <div
              key={`${item.label}-${index}`}
              className="flex min-w-8 flex-1 flex-col items-center justify-end gap-1"
              title={`${item.label}: ${item.value}`}
            >
              {showValues ? (
                <span className="text-[10px] font-semibold text-[var(--text-secondary)]">{item.value}</span>
              ) : null}
              <div
                className="w-full rounded-t-md border border-[var(--border-color)]"
                style={{
                  height: `${barHeight}px`,
                  backgroundColor: item.color || 'var(--accent)',
                }}
              />
              <span className="line-clamp-1 text-[10px] text-[var(--text-secondary)]">
                {index % labelStep === 0 || index === data.length - 1 ? item.label : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
