import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface DataTableColumn<T> {
  id: string;
  header: ReactNode;
  accessor?: keyof T | ((row: T) => ReactNode);
  cell?: (row: T) => ReactNode;
  headerClassName?: string;
  cellClassName?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T, index: number) => string;
  emptyLabel?: string;
  className?: string;
  rowClassName?: string;
}

const getValue = <T,>(row: T, column: DataTableColumn<T>) => {
  if (column.cell) return column.cell(row);
  if (typeof column.accessor === 'function') return column.accessor(row);
  if (typeof column.accessor === 'string') {
    return String((row as Record<string, unknown>)[column.accessor] ?? '');
  }
  return '';
};

export function DataTable<T>({
  data,
  columns,
  rowKey,
  emptyLabel = 'No data',
  className,
  rowClassName,
}: DataTableProps<T>) {
  return (
    <div className={cn('overflow-x-auto rounded-xl border border-[var(--border-color)]', className)}>
      <table className="min-w-full divide-y divide-[var(--border-color)] bg-[var(--surface)]">
        <thead className="bg-[var(--surface-muted)]">
          <tr>
            {columns.map((column) => (
              <th
                key={column.id}
                className={cn(
                  'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]',
                  column.headerClassName,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-color)]">
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-8 text-center text-sm text-[var(--text-secondary)]"
              >
                {emptyLabel}
              </td>
            </tr>
          ) : (
            data.map((row, index) => (
              <tr key={rowKey(row, index)} className={cn('hover:bg-[var(--surface-muted)]/40', rowClassName)}>
                {columns.map((column) => (
                  <td
                    key={`${column.id}-${rowKey(row, index)}`}
                    className={cn('px-4 py-3 text-sm text-[var(--text-primary)]', column.cellClassName)}
                  >
                    {getValue(row, column)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
