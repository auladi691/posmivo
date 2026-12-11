'use client';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Ellipsis, X } from 'lucide-react';

/** A portal keeps row actions outside the table's scroll clipping boundary. */
export function ActionMenu({
  children,
  label = 'Lainnya',
  context = '',
  iconOnly = false,
  icon,
  triggerClassName = '',
}: {
  children: ReactNode;
  label?: string;
  context?: string;
  iconOnly?: boolean;
  icon?: ReactNode;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [isMobileSheet, setIsMobileSheet] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0, maxHeight: 320 });
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const width = window.visualViewport?.width ?? window.innerWidth;
    if (width < 768) {
      setIsMobileSheet(true);
      return;
    }
    setIsMobileSheet(false);
    const rect = trigger.current.getBoundingClientRect();
    const height = Math.min(panel.current?.scrollHeight ?? 320, 400);
    const vHeight = window.visualViewport?.height ?? window.innerHeight;
    const below = vHeight - rect.bottom - 16;
    const above = rect.top - 16;
    const upwards = below < height && above > below;
    const maxHeight = Math.max(100, Math.min(400, upwards ? above : below));
    setPosition({
      top: upwards
        ? Math.max(8, rect.top - Math.min(height, maxHeight) - 6)
        : rect.bottom + 6,
      left: Math.max(8, Math.min(rect.right - 248, width - 256)),
      maxHeight,
    });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const controls = () =>
      Array.from(
        panel.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href]',
        ) ?? [],
      );
    controls().forEach((item) => item.setAttribute('role', 'menuitem'));
    controls()[0]?.focus();
    const dismiss = (e: PointerEvent) => {
      if (
        !panel.current?.contains(e.target as Node) &&
        !trigger.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    const close = (e: Event) => {
      if (e.type === 'scroll' && panel.current?.contains(e.target as Node))
        return;
      setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        e.preventDefault();
        const items = controls();
        const i = items.indexOf(document.activeElement as HTMLElement);
        const next =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? items.length - 1
              : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) %
                items.length;
        items[next]?.focus();
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', key);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', key);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`actionMenuTrigger${iconOnly ? ' iconOnly' : ''}${triggerClassName ? ` ${triggerClassName}` : ''}`}
        aria-label={`${label}${context ? `: ${context}` : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {!iconOnly && <span>{label}</span>}
        {icon ?? (
          <Ellipsis
            size={20}
            strokeWidth={1.75}
            aria-hidden="true"
            fill="none"
          />
        )}
      </button>
      {open &&
        createPortal(
          isMobileSheet ? (
            <div
              className="actionMenuBackdrop"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setOpen(false);
                  trigger.current?.focus();
                }
              }}
            >
              <div className="actionMenuSheet">
                <div className="actionMenuSheetHandle" aria-hidden="true" />
                <div className="actionMenuSheetHead">
                  <strong>{context || label}</strong>
                  <button
                    type="button"
                    className="iconButton actionMenuSheetClose"
                    aria-label="Tutup menu tindakan"
                    onClick={() => {
                      setOpen(false);
                      trigger.current?.focus();
                    }}
                  >
                    <X size={18} strokeWidth={1.9} aria-hidden="true" />
                  </button>
                </div>
                <div
                  ref={panel}
                  role="menu"
                  aria-label={`${label} ${context}`}
                  className="actionMenuPanel isSheet"
                  onClick={(e) => {
                    if (
                      (e.target as HTMLElement).closest(
                        'button:not(:disabled),a[href]',
                      )
                    ) {
                      setOpen(false);
                    }
                  }}
                >
                  {children}
                </div>
              </div>
            </div>
          ) : (
            <div
              ref={panel}
              role="menu"
              aria-label={`${label} ${context}`}
              className="actionMenuPanel"
              style={position}
              onClick={(e) => {
                if (
                  (e.target as HTMLElement).closest(
                    'button:not(:disabled),a[href]',
                  )
                ) {
                  setOpen(false);
                }
              }}
            >
              {children}
            </div>
          ),
          trigger.current?.closest('dialog') ?? document.body,
        )}
    </>
  );
}
