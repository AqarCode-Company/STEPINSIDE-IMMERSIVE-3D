import React, { useCallback, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { MOTION_EASE, MOTION_SPRING } from '../motion';

// ---------------------------------------------------------------------------
// Module-level Overlay Stack & Scroll Lock Reference Counter
// Ensures nested dialogs / drawers only respond to Escape and focus-trapping
// for the top-most overlay, and safely restores body scroll only when empty.
// ---------------------------------------------------------------------------
const overlayStack: symbol[] = [];
let savedBodyOverflow: string | null = null;
let savedBodyPaddingRight: string | null = null;

function acquireBodyScrollLock() {
  if (typeof document === 'undefined') return;
  if (overlayStack.length === 1) {
    savedBodyOverflow = document.body.style.overflow;
    savedBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      const computedPad = parseFloat(window.getComputedStyle(document.body).paddingRight || '0') || 0;
      document.body.style.paddingRight = `${computedPad + scrollbarWidth}px`;
    }
  }
}

function releaseBodyScrollLock() {
  if (typeof document === 'undefined') return;
  if (overlayStack.length === 0 && savedBodyOverflow !== null) {
    document.body.style.overflow = savedBodyOverflow;
    document.body.style.paddingRight = savedBodyPaddingRight ?? '';
    savedBodyOverflow = null;
    savedBodyPaddingRight = null;
  }
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  '[contenteditable="true"]',
  'details > summary:first-of-type',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  const candidates = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return candidates.filter((el) => {
    if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    return el.getClientRects().length > 0;
  });
}

function isPortalMenuOpen(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('[role="listbox"], [role="menu"]'));
}

interface UseAccessibleOverlayOptions {
  open: boolean;
  onClose: () => void;
  closeOnEscape: boolean;
  closeOnBackdropClick: boolean;
  restoreFocus: boolean;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
}

function useAccessibleOverlay({
  open,
  onClose,
  closeOnEscape,
  closeOnBackdropClick,
  restoreFocus,
  initialFocusRef,
}: UseAccessibleOverlayOptions) {
  const overlayIdRef = useRef<symbol>(Symbol('accessible-overlay'));
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const backdropPointerDownRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const id = overlayIdRef.current;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    overlayStack.push(id);
    acquireBodyScrollLock();

    const isTopMost = () => overlayStack[overlayStack.length - 1] === id;

    // Place initial focus inside dialog once mounted
    const focusTimer = window.requestAnimationFrame(() => {
      if (!isTopMost()) return;
      const panel = panelRef.current;
      if (!panel) return;

      if (initialFocusRef?.current && panel.contains(initialFocusRef.current)) {
        initialFocusRef.current.focus({ preventScroll: true });
        return;
      }

      // Respect declarative autoFocus inside the modal body (e.g., search inputs)
      const active = document.activeElement;
      if (active instanceof HTMLElement && panel.contains(active) && active !== panel) {
        return;
      }

      const explicitAutoFocus = panel.querySelector<HTMLElement>('[data-autofocus], [autofocus]');
      if (explicitAutoFocus) {
        explicitAutoFocus.focus({ preventScroll: true });
        return;
      }

      const focusables = getFocusableElements(panel);
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      } else {
        panel.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isTopMost()) return;

      if (e.key === 'Escape') {
        if (e.defaultPrevented || isPortalMenuOpen()) return;
        if (closeOnEscape) {
          e.preventDefault();
          e.stopPropagation();
          onCloseRef.current();
        }
        return;
      }

      if (e.key === 'Tab') {
        // Allow open Select / DropdownMenu portals to handle Tab or avoid trapping while open
        if (isPortalMenuOpen()) return;
        const panel = panelRef.current;
        if (!panel) return;

        const focusables = getFocusableElements(panel);
        if (focusables.length === 0) {
          e.preventDefault();
          panel.focus({ preventScroll: true });
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!active || !panel.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
          return;
        }

        if (e.shiftKey) {
          if (active === first || active === panel) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (!isTopMost()) return;
      const panel = panelRef.current;
      const target = e.target as HTMLElement | null;
      if (!panel || !target) return;
      if (panel.contains(target)) return;
      // Permit focus inside Select / DropdownMenu portals rendered on document.body
      if (target.closest('[role="listbox"], [role="menu"]')) return;

      const focusables = getFocusableElements(panel);
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      } else {
        panel.focus({ preventScroll: true });
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('focusin', handleFocusIn, true);

    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('focusin', handleFocusIn, true);

      const idx = overlayStack.lastIndexOf(id);
      if (idx !== -1) overlayStack.splice(idx, 1);
      releaseBodyScrollLock();

      if (restoreFocus && previousFocusRef.current?.isConnected) {
        const toFocus = previousFocusRef.current;
        window.requestAnimationFrame(() => {
          if (toFocus.isConnected) toFocus.focus({ preventScroll: true });
        });
      }
    };
  }, [open, closeOnEscape, restoreFocus, initialFocusRef]);

  const handleBackdropMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    backdropPointerDownRef.current = e.target === e.currentTarget;
  }, []);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const clickedBackdropDirectly = e.target === e.currentTarget && backdropPointerDownRef.current;
      backdropPointerDownRef.current = false;
      if (clickedBackdropDirectly && closeOnBackdropClick) {
        onCloseRef.current();
      }
    },
    [closeOnBackdropClick]
  );

  return {
    panelRef,
    handleBackdropMouseDown,
    handleBackdropClick,
  };
}

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  role?: 'dialog' | 'alertdialog';
  footer?: React.ReactNode;
  noPadding?: boolean;
  showCloseButton?: boolean;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  restoreFocus?: boolean;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-[calc(100vw-2rem)] sm:max-w-6xl',
};

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  size = 'md',
  role = 'dialog',
  footer,
  noPadding = false,
  showCloseButton = true,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  restoreFocus = true,
  initialFocusRef,
  ariaLabel,
  ariaDescribedBy,
  className = '',
  children,
}) => {
  const titleId = useId();
  const subtitleId = useId();

  const { panelRef, handleBackdropMouseDown, handleBackdropClick } = useAccessibleOverlay({
    open,
    onClose,
    closeOnEscape,
    closeOnBackdropClick,
    restoreFocus,
    initialFocusRef,
  });

  if (typeof document === 'undefined') return null;

  const hasHeader = Boolean(title || subtitle || showCloseButton);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: MOTION_EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
          onMouseDown={handleBackdropMouseDown}
          onClick={handleBackdropClick}
        >
          <motion.div
            key="modal-panel"
            ref={panelRef}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            role={role}
            aria-modal="true"
            aria-label={!title ? ariaLabel || 'Dialog' : undefined}
            aria-labelledby={title ? titleId : undefined}
            aria-describedby={ariaDescribedBy || (subtitle ? subtitleId : undefined)}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${SIZE_CLASSES[size]} rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${className}`}
          >
            {hasHeader && (title || subtitle) ? (
              <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
                <div className="flex items-start gap-2.5 min-w-0">
                  {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
                  <div className="min-w-0">
                    {title && (
                      <h3 id={titleId} className="text-base font-semibold text-slate-900 dark:text-white truncate">
                        {title}
                      </h3>
                    )}
                    {subtitle && (
                      <p id={subtitleId} className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        {subtitle}
                      </p>
                    )}
                  </div>
                </div>
                {showCloseButton && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ) : showCloseButton ? (
              <div className="flex justify-end px-4 pt-3 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : null}

            <div className={`overflow-y-auto flex-1 ${noPadding ? '' : 'p-6'}`}>{children}</div>

            {footer && (
              <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 flex items-center justify-end gap-2 shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  side?: 'end' | 'start';
  footer?: React.ReactNode;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  restoreFocus?: boolean;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  widthClass = 'max-w-md',
  side = 'end',
  footer,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  restoreFocus = true,
  initialFocusRef,
  children,
}) => {
  const titleId = useId();
  const subtitleId = useId();

  const { panelRef, handleBackdropMouseDown, handleBackdropClick } = useAccessibleOverlay({
    open,
    onClose,
    closeOnEscape,
    closeOnBackdropClick,
    restoreFocus,
    initialFocusRef,
  });

  if (typeof document === 'undefined') return null;

  const isRtl = document.documentElement.dir === 'rtl';
  const slideOffset =
    (side === 'start' && !isRtl) || (side === 'end' && isRtl) ? '-100%' : '100%';
  const sideAlignClass = side === 'start' ? 'justify-start' : 'justify-end';
  const borderSideClass = side === 'start' ? 'border-e' : 'border-s';

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: MOTION_EASE }}
          className={`fixed inset-0 z-50 flex ${sideAlignClass} bg-slate-950/60 backdrop-blur-sm`}
          onMouseDown={handleBackdropMouseDown}
          onClick={handleBackdropClick}
        >
          <motion.div
            key="drawer-panel"
            ref={panelRef}
            initial={{ x: slideOffset }}
            animate={{ x: 0 }}
            exit={{ x: slideOffset }}
            transition={MOTION_SPRING}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={subtitle ? subtitleId : undefined}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${widthClass} h-full bg-white dark:bg-slate-900 ${borderSideClass} border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="min-w-0">
                <h3 id={titleId} className="text-base font-bold text-slate-900 dark:text-white truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p id={subtitleId} className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">{children}</div>

            {footer && (
              <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
