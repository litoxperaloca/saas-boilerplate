import { RotateCcw } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface FiltersBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  rightContent?: React.ReactNode;
  onReset?: () => void;
  resetLabel?: string;
  className?: string;
}

export function FiltersBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search',
  rightContent,
  onReset,
  resetLabel = 'Reset',
  className,
}: FiltersBarProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-end justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-3',
        className,
      )}
    >
      <div className="min-w-[220px] flex-1">
        <Input
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={searchPlaceholder}
        />
      </div>
      <div className="flex flex-wrap items-end gap-2">
        {rightContent}
        {onReset ? (
          <Button type="button" variant="secondary" size="sm" onClick={onReset}>
            <RotateCcw size={14} />
            {resetLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
