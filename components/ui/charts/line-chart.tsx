import { useId } from 'react';
import { cn } from '@/lib/utils';

export interface LineChartDatum {
  label: string;
  value: number;
}

interface LineChartProps {
  data: LineChartDatum[];
  className?: string;
  height?: number;
  color?: string;
  showArea?: boolean;
  showDots?: boolean;
  emptyLabel?: string;
}

export function LineChart({
  data,
  className,
  height = 220,
  color = 'var(--accent)',
  showArea = true,
  showDots = true,
  emptyLabel = 'No data',
}: LineChartProps) {
  const gradientId = useId().replace(/:/g, '');

  if (data.length === 0) {
    return (
      <div className={cn('flex h-56 items-center justify-center text-sm text-[var(--text-secondary)]', className)}>
        {emptyLabel}
      </div>
    );
  }

  const viewWidth = Math.max(260, data.length * 70);
  const paddingTop = 14;
  const paddingBottom = 26;
  const min = Math.min(...data.map((item) => item.value));
  const max = Math.max(...data.map((item) => item.value));
  const range = max - min || 1;

  const points = data.map((item, index) => {
    const x = data.length === 1 ? viewWidth / 2 : (index / (data.length - 1)) * viewWidth;
    const normalized = (item.value - min) / range;
    const y = height - paddingBottom - normalized * (height - paddingTop - paddingBottom);
    return { x, y };
  });

  const linePath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(' ');

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  const areaPath = `${linePath} L ${lastPoint.x.toFixed(2)} ${(height - paddingBottom).toFixed(2)} L ${firstPoint.x.toFixed(2)} ${(height - paddingBottom).toFixed(2)} Z`;

  const axisStep = data.length > 8 ? Math.ceil(data.length / 6) : 1;

  return (
    <div className={cn('w-full overflow-x-auto', className)}>
      <svg viewBox={`0 0 ${viewWidth} ${height}`} className="h-auto min-w-full" role="img" aria-label="Line chart">
        <defs>
          <linearGradient id={`line-area-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = paddingTop + ratio * (height - paddingTop - paddingBottom);
          return (
            <line
              key={ratio}
              x1={0}
              y1={y}
              x2={viewWidth}
              y2={y}
              stroke="var(--border-color)"
              strokeWidth="1"
              strokeDasharray="4 6"
              opacity="0.5"
            />
          );
        })}

        {showArea ? <path d={areaPath} fill={`url(#line-area-${gradientId})`} /> : null}
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {showDots
          ? points.map((point, index) => (
              <circle key={`${point.x}-${point.y}-${index}`} cx={point.x} cy={point.y} r="3.5" fill={color} />
            ))
          : null}

        {data.map((item, index) => {
          if (index % axisStep !== 0 && index !== data.length - 1) return null;
          const x = points[index].x;
          return (
            <text
              key={`label-${item.label}-${index}`}
              x={x}
              y={height - 6}
              textAnchor="middle"
              fontSize="11"
              fill="var(--text-secondary)"
            >
              {item.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
