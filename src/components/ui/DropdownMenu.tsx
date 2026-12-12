import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { MOTION_EASE } from '../motion';

export interface DropdownMenuItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  checked?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  dividerBefore?: boolean;
  onSelect: () => void;
}

export interface DropdownMenuProps {
  triggerLabel?: string;
  triggerIcon?: React.ReactNode;
  triggerAriaLabel?: string;
  renderTrigger?: (props: { open: boolean; toggle: () => void }) => React.ReactNode;
  items: DropdownMenuItem[];
  align?: 'start' | 'end';
  size?: 'sm' | 'md';
  className?: string;
  menuClassName?: string;
}

export const DropdownMenu: React.FC<DropdownMenuProps> = ({
  triggerLabel,
  triggerIcon,
  triggerAriaLabel,
  renderTrigger,
  items,
  align = 'end',
  size = 'md',
  className = '',
  menuClassName = '',
}) => {
  const triggerId = useId();
  const menuId = `${triggerId}-menu`;
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top?: number; bottom?: number; left: number } | null>(null);

  const updatePosition = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < 220 && rect.top > spaceBelow;
    const isRtl = document.documentElement.dir === 'rtl';
    const alignRight = (align === 'end' && !isRtl) || (align === 'start' && isRtl);
    const width = 220;
    let left = alignRight ? rect.right - width : rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));

    setMenuPos({
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? window.innerHeight - rect.top + 6 : undefined,
      left,
    });
  }, [align]);

  useEffect(() => {
    if (!open) return;

    updatePosition();

    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current &&
        !rootRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onReposition = () => updatePosition();

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onReposition, true);
    window.addEventListener('resize', onReposition);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onReposition, true);
      window.removeEventListener('resize', onReposition);
    };
  }, [open, updatePosition]);

  const toggle = () => setOpen((prev) => !prev);

  const menuPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {open && menuPos && (
              <motion.div
                ref={menuRef}
                id={menuId}
                role="menu"
                aria-labelledby={triggerId}
                initial={{ opacity: 0, scale: 0.96, y: menuPos.bottom ? 6 : -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: menuPos.bottom ? 4 : -4 }}
                transition={{ duration: 0.14, ease: MOTION_EASE }}
                style={{ position: 'fixed', top: menuPos.top, bottom: menuPos.bottom, left: menuPos.left }}
                className={`z-[70] min-w-[220px] max-w-[90vw] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl py-1 ${menuClassName}`}
              >
                {items.map((item) => (
                  <React.Fragment key={item.id}>
                    {item.dividerBefore && <div className="my-1 border-t border-slate-100 dark:border-slate-800" />}
                    <button
                      type="button"
                      role="menuitem"
                      disabled={item.disabled}
                      onClick={() => {
                        if (item.disabled) return;
                        item.onSelect();
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-start text-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        item.destructive
                          ? 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {item.icon && <span className="shrink-0 opacity-80">{item.icon}</span>}
                        <span className="min-w-0">
                          <span className="block font-medium truncate">{item.label}</span>
                          {item.description && (
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {item.description}
                            </span>
                          )}
                        </span>
                      </span>
                      {item.checked && <Check className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-blue-400" />}
                    </button>
                  </React.Fragment>
                ))}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      {renderTrigger ? (
        renderTrigger({ open, toggle })
      ) : (
        <button
          id={triggerId}
          type="button"
          onClick={toggle}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={triggerAriaLabel || triggerLabel}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer ${
            size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
          }`}
        >
          {triggerIcon}
          {triggerLabel && <span>{triggerLabel}</span>}
          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
      {menuPortal}
    </div>
  );
};
