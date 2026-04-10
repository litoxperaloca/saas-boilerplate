import { Input } from '@/components/ui/input';

interface DateRangePickerProps {
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  fromLabel?: string;
  toLabel?: string;
}

export function DateRangePicker({
  from,
  to,
  onFromChange,
  onToChange,
  fromLabel = 'From',
  toLabel = 'To',
}: DateRangePickerProps) {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-xs text-[var(--text-secondary)]">{fromLabel}</span>
        <Input
          type="date"
          value={from}
          onChange={(event) => onFromChange(event.target.value)}
          className="h-8 min-w-[130px] text-xs"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-[var(--text-secondary)]">{toLabel}</span>
        <Input
          type="date"
          value={to}
          onChange={(event) => onToChange(event.target.value)}
          className="h-8 min-w-[130px] text-xs"
        />
      </label>
    </div>
  );
}
