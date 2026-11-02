'use client';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

/** A portal keeps row actions outside the table's scroll clipping boundary. */
export function ActionMenu({
  children,
  label = 'Lainnya',
  context = '',
  iconOnly = false,
}: {
  children: ReactNode;
  label?: string;
  context?: string;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0, maxHeight: 320 });
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const rect = trigger.current.getBoundingClientRect();
    const height = Math.min(panel.current?.scrollHeight ?? 320, 400);
    const below = window.innerHeight - rect.bottom - 16;
    const above = rect.top - 16;
    const upwards = below < height && above > below;
    const maxHeight = Math.max(100, Math.min(400, upwards ? above : below));
    setPosition({
      top: upwards
        ? Math.max(8, rect.top - Math.min(height, maxHeight) - 6)
        : rect.bottom + 6,
      left: Math.max(8, Math.min(rect.right - 248, window.innerWidth - 256)),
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
      if (e.key === 'Tab') setOpen(false);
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
        className={`actionMenuTrigger${iconOnly ? ' iconOnly' : ''}`}
        aria-label={`${label}${context ? `: ${context}` : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {!iconOnly && <span>{label}</span>}
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
          fill="currentColor"
        >
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {open &&
        createPortal(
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
          </div>,
          trigger.current?.closest('dialog') ?? document.body,
        )}
    </>
  );
}
