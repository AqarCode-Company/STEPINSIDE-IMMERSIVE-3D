import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { EmptyState } from './Primitives';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
  children: React.ReactNode;
}

const CARD_PADDING: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-6 sm:p-8',
};

export const Card: React.FC<CardProps> = ({
  padding = 'md',
  interactive = false,
  className = '',
  children,
  ...props
}) => (
  <div
    {...props}
    className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${CARD_PADDING[padding]} ${
      interactive ? 'hover:border-blue-500/60 transition-colors cursor-pointer' : ''
    } ${className}`}
  >
    {children}
  </div>
);

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  sublabel?: string;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, sublabel, className = '' }) => (
  <div
    className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 ${className}`}
  >
    <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
    <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">{value}</div>
    {sublabel && <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{sublabel}</div>}
  </div>
);

export type SemanticTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const TONE_CLASSES: Record<SemanticTone, string> = {
  neutral: 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300',
  info: 'border-blue-200 dark:border-blue-900/70 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300',
  success:
    'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
  warning:
    'border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300',
  danger: 'border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/40 text-red-700 dark:text-red-300',
};

export interface StatusLabelProps {
  label: string;
  tone?: SemanticTone;
  icon?: React.ReactNode;
  className?: string;
}

export const StatusLabel: React.FC<StatusLabelProps> = ({
  label,
  tone = 'neutral',
  icon,
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]} ${className}`}
  >
    {icon}
    <span>{label}</span>
  </span>
);

export interface ProgressBarProps {
  label: string;
  value: number;
  max?: number;
  valueLabel?: string;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  label,
  value,
  max = 100,
  valueLabel,
  className = '',
}) => {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  return (
    <div className={`space-y-1 ${className}`}>
      <div className="flex justify-between text-xs gap-2">
        <span className="font-medium text-slate-700 dark:text-slate-300 truncate">{label}</span>
        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
          {valueLabel ?? `${pct}%`}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
      >
        <div
          className="h-full bg-blue-600 rounded-full transition-transform duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'start' | 'end';
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  cellClassName?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: Array<DataTableColumn<T>>;
  keyExtractor: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  className?: string;
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  onRowClick,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your filters or create a new entry.',
  emptyActionLabel,
  onEmptyAction,
  className = '',
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return data;
    const getter = col.sortValue;
    return [...data].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (av === bv) return 0;
      const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [columns, data, sortDir, sortKey]);

  const handleSort = (col: DataTableColumn<T>) => {
    if (!col.sortValue) return;
    if (sortKey === col.key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(col.key);
      setSortDir('desc');
    }
  };

  if (data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  return (
    <div
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto ${className}`}
    >
      <table className="w-full text-start text-xs">
        <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
          <tr>
            {columns.map((col) => {
              const isSorted = sortKey === col.key;
              return (
                <th
                  key={col.key}
                  className={`py-3 px-4 font-medium whitespace-nowrap ${
                    col.align === 'end' ? 'text-end' : 'text-start'
                  }`}
                >
                  {col.sortValue ? (
                    <button
                      type="button"
                      onClick={() => handleSort(col)}
                      className={`inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer ${
                        col.align === 'end' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.header}</span>
                      {isSorted ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="w-3 h-3 text-blue-600" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-blue-600" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 opacity-50" />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {sortedData.map((row) => (
            <tr
              key={keyExtractor(row)}
              onClick={() => onRowClick?.(row)}
              className={
                onRowClick ? 'hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors' : ''
              }
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`py-3 px-4 ${col.align === 'end' ? 'text-end' : 'text-start'} ${
                    col.cellClassName || ''
                  }`}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
