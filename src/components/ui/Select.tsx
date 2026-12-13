import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { MOTION_EASE } from '../motion';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface SelectProps<T extends string = string> {
  id?: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<SelectOption<T>>;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  size?: 'sm' | 'md';
  align?: 'start' | 'end';
  ariaLabel?: string;
  className?: string;
  menuClassName?: string;
}

interface MenuPosition {
  top?: number;
  bottom?: number;
  left: number;
  minWidth: number;
  openUpward: boolean;
}

export function Select<T extends string = string>({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select option...',
  disabled = false,
  error,
  searchable = false,
  searchPlaceholder = 'Filter options...',
  size = 'md',
  align = 'start',
  ariaLabel,
  className = '',
  menuClassName = '',
}: SelectProps<T>) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const listboxId = `${controlId}-listbox`;

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q))
    );
  }, [options, query]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < 240 && rect.top > spaceBelow;
    const isRtl = document.documentElement.dir === 'rtl';
    const alignRight = (align === 'end' && !isRtl) || (align === 'start' && isRtl);

    const minWidth = Math.max(rect.width, 160);
    let left = alignRight ? rect.right - minWidth : rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - minWidth - 8));

    setMenuPos({
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? window.innerHeight - rect.top + 6 : undefined,
      left,
      minWidth,
      openUpward,
    });
  }, [align]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }

    updatePosition();

    const selectedIdx = filteredOptions.findIndex((o) => o.value === value && !o.disabled);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : filteredOptions.findIndex((o) => !o.disabled));

    if (searchable) {
      window.setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [open, searchable, value, filteredOptions, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current &&
        !rootRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open, updatePosition]);

  const commitSelection = (option: SelectOption<T>) => {
    if (option.disabled) return;
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const moveFocus = (delta: 1 | -1) => {
    if (filteredOptions.length === 0) return;
    let next = activeIndex;
    for (let i = 0; i < filteredOptions.length; i++) {
      next = (next + delta + filteredOptions.length) % filteredOptions.length;
      if (!filteredOptions[next]?.disabled) {
        setActiveIndex(next);
        return;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveFocus(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveFocus(-1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      const firstIdx = filteredOptions.findIndex((o) => !o.disabled);
      if (firstIdx >= 0) setActiveIndex(firstIdx);
    } else if (e.key === 'End') {
      e.preventDefault();
      for (let i = filteredOptions.length - 1; i >= 0; i--) {
        if (!filteredOptions[i].disabled) {
          setActiveIndex(i);
          break;
        }
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredOptions[activeIndex];
      if (target && !target.disabled) {
        commitSelection(target);
      }
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const sizeStyles =
    size === 'sm'
      ? 'px-2.5 py-1.5 text-xs rounded-lg gap-1.5 min-h-[32px]'
      : 'px-3.5 py-2.5 text-sm rounded-lg gap-2 min-h-[42px]';

  const menuElement =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {open && menuPos && (
              <motion.div
                ref={menuRef}
                id={listboxId}
                role="listbox"
                aria-labelledby={controlId}
                onKeyDown={handleKeyDown}
                initial={{ opacity: 0, scale: 0.97, y: menuPos.openUpward ? 6 : -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: menuPos.openUpward ? 4 : -4 }}
                transition={{ duration: 0.14, ease: MOTION_EASE }}
                style={{
                  position: 'fixed',
                  top: menuPos.top,
                  bottom: menuPos.bottom,
                  left: menuPos.left,
                  minWidth: menuPos.minWidth,
                }}
                className={`z-[70] max-w-[min(340px,92vw)] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden ${menuClassName}`}
              >
                {searchable && (
                  <div className="p-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5">
                      <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={searchPlaceholder}
                        className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="max-h-60 overflow-y-auto py-1">
                  {filteredOptions.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                      No matching options
                    </div>
                  ) : (
                    filteredOptions.map((opt, idx) => {
                      const isSelected = opt.value === value;
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          disabled={opt.disabled}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => commitSelection(opt)}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-start transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            size === 'sm' ? 'text-xs' : 'text-sm'
                          } ${
                            isSelected
                              ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                              : isActive
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                                : 'text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate">{opt.label}</div>
                            {opt.description && (
                              <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 truncate">
                                {opt.description}
                              </div>
                            )}
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-blue-400" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className={`relative ${className}`} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between border bg-white dark:bg-slate-950 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${sizeStyles} ${
          error
            ? 'border-red-500 dark:border-red-500 text-slate-900 dark:text-white'
            : open
              ? 'border-blue-600 ring-2 ring-blue-600/20 text-slate-900 dark:text-white'
              : 'border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:border-slate-400 dark:hover:border-slate-600'
        }`}
      >
        <span className={`truncate ${selectedOption ? '' : 'text-slate-500 dark:text-slate-500'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-slate-500 transition-transform duration-150 ${
            open ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
          }`}
        />
      </button>
      {menuElement}
    </div>
  );
}
