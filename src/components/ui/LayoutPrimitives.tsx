import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface SegmentedOption<T extends string = string> {
  value: T;
  label?: string;
  icon?: React.ReactNode;
  ariaLabel?: string;
  count?: number;
}

export interface SegmentedControlProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: Array<SegmentedOption<T>>;
  size?: 'xs' | 'sm' | 'md';
  variant?: 'segmented' | 'buttons' | 'underline';
  leadingIcon?: React.ReactNode;
  fullWidth?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function SegmentedControl<T extends string = string>({
  value,
  onChange,
  options,
  size = 'sm',
  variant = 'segmented',
  leadingIcon,
  fullWidth = false,
  className = '',
  ariaLabel,
}: SegmentedControlProps<T>) {
  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`flex items-center gap-6 border-b border-slate-200 dark:border-slate-800 overflow-x-auto ${className}`}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={opt.ariaLabel || opt.label}
              onClick={() => onChange(opt.value)}
              className={`inline-flex items-center gap-2 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-blue-600 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {opt.icon}
              {opt.label && <span>{opt.label}</span>}
              {opt.count !== undefined && (
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">{opt.count}</span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === 'buttons') {
    return (
      <div role="tablist" aria-label={ariaLabel} className={`flex flex-wrap gap-2 ${className}`}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={opt.ariaLabel || opt.label}
              onClick={() => onChange(opt.value)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {opt.icon}
              {opt.label && <span>{opt.label}</span>}
              {opt.count !== undefined && (
                <span className="font-mono text-[11px] opacity-80 tabular-nums">{opt.count}</span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  const paddingClass =
    size === 'xs'
      ? 'px-2 py-0.5 text-[11px]'
      : size === 'sm'
        ? 'px-2.5 py-1 text-xs'
        : 'px-3 py-1.5 text-xs sm:text-sm';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-1 ${
        fullWidth ? 'w-full' : 'max-w-full overflow-x-auto'
      } ${className}`}
    >
      {leadingIcon && <span className="ps-1.5 pe-0.5 text-slate-400 shrink-0">{leadingIcon}</span>}
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={opt.ariaLabel || opt.label}
            title={opt.ariaLabel || opt.label}
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${paddingClass} ${
              fullWidth ? 'flex-1' : ''
            } ${
              active
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {opt.icon}
            {opt.label && <span>{opt.label}</span>}
            {opt.count !== undefined && (
              <span className="font-mono text-[11px] opacity-75 tabular-nums">{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface AccordionItem {
  id: string;
  title: string;
  content: React.ReactNode;
}

export interface AccordionProps {
  items: AccordionItem[];
  defaultOpenIds?: string[];
  allowMultiple?: boolean;
  className?: string;
}

export const Accordion: React.FC<AccordionProps> = ({
  items,
  defaultOpenIds = [],
  allowMultiple = false,
  className = '',
}) => {
  const [openIds, setOpenIds] = useState<string[]>(defaultOpenIds);

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const isOpen = prev.includes(id);
      if (allowMultiple) {
        return isOpen ? prev.filter((item) => item !== id) : [...prev, id];
      }
      return isOpen ? [] : [id];
    });
  };

  return (
    <div className={`divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800 ${className}`}>
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        return (
          <div key={item.id} className="py-4">
            <button
              type="button"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              className="w-full flex items-center justify-between gap-4 text-start text-sm font-semibold text-slate-900 dark:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
            >
              <span>{item.title}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                  isOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export interface TooltipProps {
  label: string;
  position?: 'top' | 'bottom';
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ label, position = 'bottom', children }) => (
  <span className="group/tooltip relative inline-flex">
    {children}
    <span
      role="tooltip"
      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-40 whitespace-nowrap rounded-md bg-slate-900 dark:bg-slate-800 border border-slate-700 px-2 py-1 text-[11px] font-medium text-white shadow-md opacity-0 group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100 transition-opacity duration-150 ${
        position === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
      }`}
    >
      {label}
    </span>
  </span>
);
