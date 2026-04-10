import { cn } from '@/lib/utils';

export interface DonutChartSegment {
  label: string;
  value: number;
  color?: string;
}

interface DonutChartProps {
  data: DonutChartSegment[];
  className?: string;
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerValue?: string | number;
  showLegend?: boolean;
  emptyLabel?: string;
}

const defaultPalette = ['#3b82f6', '#14b8a6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export function DonutChart({
  data,
  className,
  size = 190,
  strokeWidth = 18,
  centerLabel,
  centerValue,
  showLegend = true,
  emptyLabel = 'No data',
}: DonutChartProps) {
  const total = data.reduce((acc, item) => acc + Math.max(0, item.value), 0);
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulated = 0;

  return (
    <div className={cn('flex flex-wrap items-center gap-6', className)}>
      <div className="relative" style={{ width: `${size}px`, height: `${size}px` }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Donut chart">
          <circle cx={center} cy={center} r={radius} fill="none" stroke="var(--surface-muted)" strokeWidth={strokeWidth} />
          {total > 0
            ? data.map((segment, index) => {
                const safeValue = Math.max(0, segment.value);
                const sliceLength = (safeValue / total) * circumference;
                const dashArray = `${sliceLength} ${circumference}`;
                const dashOffset = -accumulated;
                accumulated += sliceLength;
                return (
                  <circle
                    key={`${segment.label}-${index}`}
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke={segment.color || defaultPalette[index % defaultPalette.length]}
                    strokeWidth={strokeWidth}
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="butt"
                    transform={`rotate(-90 ${center} ${center})`}
                  />
                );
              })
            : null}
        </svg>
        {(centerLabel || centerValue != null) && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            {centerValue != null ? (
              <p className="text-xl font-bold text-[var(--text-primary)]">{centerValue}</p>
            ) : null}
            {centerLabel ? <p className="text-xs text-[var(--text-secondary)]">{centerLabel}</p> : null}
          </div>
        )}
      </div>

      {showLegend ? (
        data.length > 0 ? (
          <ul className="space-y-2">
            {data.map((segment, index) => {
              const safeValue = Math.max(0, segment.value);
              const ratio = total > 0 ? (safeValue / total) * 100 : 0;
              return (
                <li key={`${segment.label}-${index}`} className="flex items-center gap-2 text-sm">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: segment.color || defaultPalette[index % defaultPalette.length] }}
                  />
                  <span className="text-[var(--text-primary)]">{segment.label}</span>
                  <span className="text-[var(--text-secondary)]">{safeValue}</span>
                  <span className="text-xs text-[var(--text-secondary)]">({ratio.toFixed(1)}%)</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-[var(--text-secondary)]">{emptyLabel}</p>
        )
      ) : null}
    </div>
  );
}
