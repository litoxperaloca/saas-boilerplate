import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  helperText?: string;
  className?: string;
}

export function StatCard({ label, value, helperText, className }: StatCardProps) {
  return (
    <div className={cn('rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-4 shadow-sm', className)}>
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">{label}</p>
      <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{value}</p>
      {helperText ? <p className="mt-1 text-xs text-[var(--text-secondary)]">{helperText}</p> : null}
    </div>
  );
}
